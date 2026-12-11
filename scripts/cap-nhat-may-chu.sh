#!/usr/bin/env bash
# CẬP NHẬT CASA MẦM NON TRÊN MÁY CHỦ — có đường lui (Đ261g).
#
# Cài một lần (bản chép nằm NGOÀI kho mã, để `git pull` không thay tệp đang chạy):
#     cp /opt/casa-mamnon/scripts/cap-nhat-may-chu.sh ~/cap-nhat.sh && chmod +x ~/cap-nhat.sh
# Mỗi lần cập nhật:
#     ~/cap-nhat.sh
#
# Thứ tự, và bước nào hỏng thì sao:
#   1. Kho mã có sửa tay chưa commit → DỪNG, không đụng gì.
#   2. Sao lưu (npm run backup). Hỏng → DỪNG, không đụng gì.
#   3. Lấy mã mới (git fetch). Kiểm app có đang chạy đúng mã trên ổ đĩa không
#      (Đ285): mã đã được lấy về bằng cách khác (`git pull` tay) mà app chưa khởi
#      động lại thì app vẫn chạy bản cũ — tìm bản đó trong reflog (HEAD lúc app
#      khởi động), đưa mã về đó, rồi đi tiếp bước 4–7 như cập nhật thường: lần lấy
#      tay có đổi thư viện thì vẫn được cài, không lên thì vẫn quay lui; dừng giữa
#      chừng thì trả mã về chỗ cũ. Không có gì mới: app đúng bản → thoát; app đang
#      ngừng → khởi động; không tìm được bản app đang chạy → DỪNG, không khởi động
#      lại mò.
#   4. package.json / package-lock.json đổi → `npm ci` vào THƯ MỤC TẠM. Hỏng
#      (mất mạng giữa chừng) → DỪNG: mã và node_modules đang chạy còn nguyên.
#      Bản cũ `npm ci` xoá node_modules TRƯỚC khi cài: mất mạng giữa chừng là
#      app đang chạy mất thư viện nạp muộn (web-push), và lần tự khởi động lại
#      kế tiếp thì chết hẳn.
#   5. Đổi sang mã mới, đổi chỗ node_modules (bản cũ giữ ở node_modules.truoc-cap-nhat).
#   6. Khởi động lại HAI LẦN, mỗi lần chờ /healthz trả {"ok":true}. Lần hai bắt lỗi
#      lược đồ dữ liệu chỉ chết từ lần chạy thứ hai.
#   7. Hỏng ở bước 6 → QUAY LUI: mã cũ + node_modules cũ, khởi động lại, kiểm lại,
#      rồi báo người trực (scripts/canh-may.js --gui, nếu đã đặt kênh báo).
#      Dữ liệu KHÔNG tự khôi phục — xem mục "Quay lui" của docs/MAY-CHU-THU-INTERDATA.md.
#
# Biến môi trường (đều có mặc định cho máy InterData):
#   MA_NGUON=/opt/casa-mamnon  DATA_DIR=/var/lib/casa-mamnon  DICH_VU=casa-mamnon
#   NHANH=main  PORT=3000  TEN_MIEN=(trống; có thì kiểm thêm https://TEN_MIEN/healthz)
#   CANH_ENV=/etc/casa-mamnon/canh-may.env (kênh báo của scripts/canh-may.js, nếu có)
#   CHO_GIAY=40 (chờ /healthz tối đa bao lâu mỗi lần khởi động)
set -Eeuo pipefail

MA_NGUON="${MA_NGUON:-/opt/casa-mamnon}"
DATA_DIR="${DATA_DIR:-/var/lib/casa-mamnon}"
DICH_VU="${DICH_VU:-casa-mamnon}"
NHANH="${NHANH:-main}"
PORT="${PORT:-3000}"
TEN_MIEN="${TEN_MIEN:-}"
CANH_ENV="${CANH_ENV:-/etc/casa-mamnon/canh-may.env}"
CHO_GIAY="${CHO_GIAY:-40}"
export DATA_DIR
# Đường dẫn tuyệt đối của chính tệp này, lấy TRƯỚC khi `cd` (gọi `./cap-nhat.sh`
# thì đường dẫn tương đối hết đúng sau khi cd vào kho mã).
BAN_NAY="$(readlink -f "${BASH_SOURCE[0]}" 2>/dev/null || echo "${BASH_SOURCE[0]}")"

loi() { printf '\n✘ %s\n' "$*" >&2; }
buoc() { printf '\n▶ %s\n' "$*"; }

bao_nguoi_truc() {
  local tin="$1"
  (
    set +e
    if [ -r "$CANH_ENV" ]; then set -a; . "$CANH_ENV"; set +a; fi
    node "$MA_NGUON/scripts/canh-may.js" --gui "$tin"
  ) || loi "Chưa gửi được tin cho người trực (xem dòng trên). Tự báo bằng tay."
}

cho_healthz() {
  local i
  for ((i = 0; i < CHO_GIAY; i += 2)); do
    if curl -fsS -m 5 -H 'X-Forwarded-Proto: https' "http://127.0.0.1:$PORT/healthz" 2>/dev/null | grep -q '"ok":true'; then
      if [ -z "$TEN_MIEN" ] || curl -fsS -m 10 "https://$TEN_MIEN/healthz" 2>/dev/null | grep -q '"ok":true'; then
        return 0
      fi
    fi
    sleep 2
  done
  return 1
}

khoi_dong_va_kiem() {
  sudo systemctl restart "$DICH_VU" && cho_healthz
}

# Đ285. Giờ (giây Unix) tiến trình của dịch vụ khởi động. Trống nếu không đọc được.
# In 0 nếu dịch vụ không chạy (MainPID=0).
gio_app_khoi_dong() {
  local pid giay
  pid="$(systemctl show "$DICH_VU" -p MainPID --value 2>/dev/null || true)"
  [ -n "$pid" ] || return 0
  if [ "$pid" = 0 ]; then echo 0; return 0; fi
  giay="$(ps -o etimes= -p "$pid" 2>/dev/null | tr -d ' ' || true)"
  case "$giay" in ''|*[!0-9]*) return 0 ;; esac
  echo $(( $(date +%s) - giay ))
}

# Đ285. Giờ (giây Unix) mã trên ổ đĩa đổi lần cuối: lúc HEAD dời chỗ trên máy này
# (reflog — có cả khi `git pull` tay), không có reflog thì lấy giờ của commit.
gio_ma_doi() {
  local t
  t="$(git reflog -1 --date=unix --format=%gd 2>/dev/null | sed -n 's/.*@{\([0-9][0-9]*\)}.*/\1/p' || true)"
  [ -n "$t" ] || t="$(git log -1 --format=%ct)"
  echo "$t"
}

# Đ285. Bản mã app đang chạy: HEAD lúc app khởi động (dòng reflog mới nhất không
# muộn hơn giờ khởi động). Trống nếu reflog không có dòng nào đủ cũ.
ban_app_dang_chay() {
  local moc="$1" sha gd t
  while read -r sha gd; do
    t="$(printf '%s' "$gd" | sed -n 's/.*@{\([0-9][0-9]*\)}.*/\1/p')"
    [ -n "$t" ] || continue
    if [ "$t" -le "$moc" ]; then echo "$sha"; return 0; fi
  done < <(git reflog --date=unix --format='%H %gd' 2>/dev/null || true)
}

# Đ285. ~/cap-nhat.sh là bản CHÉP ra ngoài kho: script trong kho có sửa thì bản
# chép không tự đổi theo. Nhắc chép lại khi hai bản khác nhau.
nhac_chep_lai() {
  local ban_kho="$MA_NGUON/scripts/cap-nhat-may-chu.sh" ban_nay="$BAN_NAY"
  [ -f "$ban_kho" ] || return 0
  [ "$(readlink -f "$ban_nay")" = "$(readlink -f "$ban_kho")" ] && return 0
  if ! cmp -s "$ban_nay" "$ban_kho"; then
    echo
    echo "⚠ Script cập nhật trong kho đã có bản mới hơn tệp bạn vừa chạy. Chép lại một lần:"
    echo "    cp $ban_kho $ban_nay && chmod +x $ban_nay"
  fi
}

dang_gio() { date -d "@$1" '+%H:%M %d/%m/%Y' 2>/dev/null || echo "$1"; }

cd "$MA_NGUON"

buoc "1/6 Soát kho mã"
if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
  loi "Kho mã ở $MA_NGUON có sửa tay chưa commit — không cập nhật đè lên:"
  git status --short --untracked-files=no >&2
  exit 1
fi
CU="$(git rev-parse HEAD)"
echo "Bản đang chạy: $(git log --oneline -1)"

buoc "2/6 Sao lưu trước khi cập nhật"
if ! node scripts/backup.js; then
  loi "Sao lưu hỏng — dừng, chưa đổi gì. App vẫn chạy bản cũ."
  exit 1
fi
BAN_SAO="$(ls -1t "$DATA_DIR"/backups/school-*.db.gz 2>/dev/null | head -1 || true)"
echo "Bản sao trước cập nhật: ${BAN_SAO:-không thấy}"

buoc "3/6 Lấy mã mới ($NHANH)"
git fetch -q origin "$NHANH"
MOI="$(git rev-parse "origin/$NHANH")"
# Đ285. Mã trên ổ đĩa có thể đã được lấy về bằng tay (`git pull`) mà app chưa khởi
# động lại — app vẫn chạy bản cũ. Tìm bản đó (HEAD lúc app khởi động), đưa mã về
# đó rồi cập nhật như thường: lần lấy tay có đổi thư viện thì vẫn được cài vào thư
# mục tạm, không lên thì quay lui về đúng bản app đang chạy. Áp cho cả khi nhánh
# chính đã có thêm bản mới sau lần lấy tay.
HEAD_GOC="$CU"
APP_LEN="$(gio_app_khoi_dong)"
DANG_CHAY=""
if [ -n "$APP_LEN" ] && [ "$APP_LEN" != 0 ]; then
  DANG_CHAY="$(ban_app_dang_chay "$APP_LEN")"
  if [ -n "$DANG_CHAY" ] && [ "$DANG_CHAY" != "$CU" ] && git merge-base --is-ancestor "$DANG_CHAY" "$CU"; then
    buoc "Mã đã lấy về bằng tay nhưng app VẪN CHẠY BẢN CŨ (app khởi động lúc $(dang_gio "$APP_LEN")) — đưa mã về bản app đang chạy ($(git log --oneline -1 "$DANG_CHAY")) rồi cập nhật như thường"
    git reset -q --hard "$DANG_CHAY"
    CU="$DANG_CHAY"
  fi
fi
# Dừng trước khi đổi mã (cài thư viện hỏng…) mà đã đưa mã về bản app đang chạy →
# trả mã về đúng chỗ cũ, để mã và node_modules trên ổ đĩa còn khớp nhau như lúc đầu.
tra_ma_ve_cho_cu() {
  if [ "$(git rev-parse HEAD)" != "$HEAD_GOC" ]; then git reset -q --hard "$HEAD_GOC"; fi
}
if [ "$MOI" = "$CU" ]; then
  if [ -z "$APP_LEN" ]; then
    echo "Đã là bản mới nhất, không có gì để cập nhật."
    echo "  (Không đọc được giờ app khởi động. Nếu vừa lấy mã bằng tay thì khởi động lại: sudo systemctl restart $DICH_VU)"
    nhac_chep_lai
    exit 0
  fi
  if [ "$APP_LEN" = 0 ]; then
    # App đang ngừng: không còn gì để giữ, khởi động là việc duy nhất.
    buoc "Mã đã là bản mới nhất nhưng app ĐANG KHÔNG CHẠY — khởi động lại hai lần, mỗi lần chờ /healthz"
    if ! khoi_dong_va_kiem || ! khoi_dong_va_kiem; then
      sudo journalctl -u "$DICH_VU" -n 30 --no-pager >&2 || true
      bao_nguoi_truc "App đang ngừng, khởi động $(git rev-parse --short HEAD) KHÔNG LÊN — cần người vào máy ngay. Bản sao trước đó: ${BAN_SAO##*/}. Xem: sudo journalctl -u $DICH_VU -n 100"
      loi "App đang ngừng và không lên với mã đang có trên máy — xem mục \"Quay lui\" trong docs/MAY-CHU-THU-INTERDATA.md."
      exit 1
    fi
    echo
    echo "✔ App đã chạy: $(git log --oneline -1)"
    nhac_chep_lai
    exit 0
  fi
  MA_DOI="$(gio_ma_doi)"
  if [ "$DANG_CHAY" = "$CU" ] || { [ -z "$DANG_CHAY" ] && [ "$APP_LEN" -ge "$MA_DOI" ]; }; then
    echo "Đã là bản mới nhất, không có gì để cập nhật."
    echo "  App đang chạy đúng bản này (khởi động lúc $(dang_gio "$APP_LEN"))."
    nhac_chep_lai
    exit 0
  fi
  # Không biết chắc app đang chạy bản nào → không khởi động lại mò: lần lấy mã
  # tay có thể đã đổi thư viện mà chưa cài, khởi động lại là sập app đang chạy.
  loi "Mã trên máy đã đổi sau lúc app khởi động ($(dang_gio "$APP_LEN")), nhưng không tìm được app đang chạy bản nào — KHÔNG tự khởi động lại. App vẫn chạy như cũ."
  echo "  Cần người xem: git -C $MA_NGUON reflog -10 --date=iso" >&2
  echo "  Tìm dòng ngay trước lúc app khởi động, đưa mã về đó rồi chạy lại script này:" >&2
  echo "    git -C $MA_NGUON reset --hard <mã-bản-đó> && $BAN_NAY" >&2
  nhac_chep_lai
  exit 1
fi
git log --oneline -20 "$CU..$MOI"

TAM=""
CAI_THU_VIEN=0
if ! git diff --quiet "$CU" "$MOI" -- package.json package-lock.json; then
  CAI_THU_VIEN=1
  buoc "4/6 Thư viện đổi — cài vào thư mục tạm (node_modules đang chạy còn nguyên)"
  TAM="$(mktemp -d "$MA_NGUON/.cai-thu-vien.XXXXXX")"
  git show "$MOI:package.json" > "$TAM/package.json"
  git show "$MOI:package-lock.json" > "$TAM/package-lock.json"
  # Bỏ mục scripts: "prepare" của kho gọi scripts/cai-hook.js, không có trong thư mục tạm.
  node -e 'const f=process.argv[1],fs=require("fs"),p=JSON.parse(fs.readFileSync(f));delete p.scripts;fs.writeFileSync(f,JSON.stringify(p,null,2))' "$TAM/package.json"
  if ! (cd "$TAM" && npm ci --omit=dev --no-audit --no-fund); then
    rm -rf "$TAM"
    tra_ma_ve_cho_cu
    loi "Cài thư viện hỏng (thường là mất mạng) — dừng, chưa đổi gì. App vẫn chạy bản cũ."
    exit 1
  fi
else
  buoc "4/6 Thư viện không đổi — bỏ qua npm ci"
fi

quay_lui() {
  loi "Bản mới không lên được — QUAY LUI về $(git log --oneline -1 "$CU")"
  git reset -q --hard "$CU"
  if [ "$CAI_THU_VIEN" = 1 ] && [ -d node_modules.truoc-cap-nhat ]; then
    rm -rf node_modules.hong && mv node_modules node_modules.hong 2>/dev/null || true
    mv node_modules.truoc-cap-nhat node_modules
    rm -rf node_modules.hong
  fi
  local tt="bản cũ đã chạy lại"
  if ! khoi_dong_va_kiem; then
    tt="BẢN CŨ CŨNG KHÔNG LÊN — app đang ngừng, cần người vào máy ngay"
  fi
  sudo journalctl -u "$DICH_VU" -n 30 --no-pager >&2 || true
  bao_nguoi_truc "Cập nhật $(git rev-parse --short "$MOI") HỎNG, đã quay lui mã về $(git rev-parse --short "$CU"): $tt. Bản sao trước cập nhật: ${BAN_SAO##*/}. Xem: sudo journalctl -u $DICH_VU -n 100"
  loi "Đã quay lui: $tt. Nếu bản mới đã kịp ghi dữ liệu kiểu mới, xem mục \"Quay lui\" trong docs/MAY-CHU-THU-INTERDATA.md."
  exit 1
}

buoc "5/6 Đổi sang bản mới"
if ! git merge -q --ff-only "$MOI"; then
  [ -n "$TAM" ] && rm -rf "$TAM"
  tra_ma_ve_cho_cu
  loi "Bản mới không nối tiếp được bản trên máy (nhánh $NHANH bị viết lại?) — dừng, chưa đổi gì. App vẫn chạy bản cũ."
  exit 1
fi
if [ "$CAI_THU_VIEN" = 1 ]; then
  rm -rf node_modules.truoc-cap-nhat
  [ -d node_modules ] && mv node_modules node_modules.truoc-cap-nhat
  mv "$TAM/node_modules" node_modules
  rm -rf "$TAM"
fi

# Thư mục dữ liệu chỉ tài khoản chạy app đọc được: trong đó có hồ sơ trẻ, ảnh
# khuôn mặt và bản sao lưu. Máy cài theo bản hướng dẫn cũ (mkdir không chmod) để
# 755 — lần cập nhật nào cũng khoá lại, không đụng tới nội dung bên trong.
if [ -d "$DATA_DIR" ] && [ "$(stat -c %a "$DATA_DIR" 2>/dev/null)" != "700" ]; then
  if chmod 700 "$DATA_DIR" 2>/dev/null; then
    echo "  Đã khoá thư mục dữ liệu $DATA_DIR (chmod 700): chỉ tài khoản chạy app đọc được."
  else
    loi "Chưa khoá được quyền $DATA_DIR — chạy tay: sudo chmod 700 $DATA_DIR"
  fi
fi

buoc "6/6 Khởi động lại hai lần, mỗi lần chờ /healthz"
khoi_dong_va_kiem || quay_lui
khoi_dong_va_kiem || quay_lui

echo
echo "✔ Đã cập nhật: $(git log --oneline -1)"
if [ -n "$TEN_MIEN" ]; then
  curl -s "https://$TEN_MIEN/sw.js" | grep "const VERSION" || true
fi
echo "Điện thoại đã cài app: mở, đóng hẳn, mở lại — lần mở thứ hai mới là bản mới."
nhac_chep_lai
