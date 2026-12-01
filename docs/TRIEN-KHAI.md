# Triển khai CASA Mầm non lên máy chủ thật

Đây là tài liệu triển khai **của app 2**. Hai tệp `CAP-NHAT-MAY-CHU.md` và
`MAY-CHU-THU-ORACLE.md` là của **app 1** (SchoolConnect, trường tiểu học, đang
chạy thật) — chúng vẫn đúng cho app 1 và không được sửa theo app 2.

---

## Đọc phần này trước, đừng bỏ qua

**Chủ dự án chốt ngày 12/11/2026: app này triển khai trên VPS đặt tại Việt
Nam.** Tệp này chỉ còn một đường đi, không còn kịch bản nào khác để chọn.

Dữ liệu ở app này là thông tin trẻ **12 tháng – 6 tuổi**, kèm **ảnh khuôn mặt**
và **hồ sơ sức khoẻ** — nhóm dữ liệu nhạy cảm theo Nghị định 13/2023/NĐ-CP và
Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15. Hai hệ quả:

1. **Máy chủ phải đặt tại Việt Nam.** Không phải vì luật cấm hẳn việc đặt ở
   nước ngoài, mà vì đặt ngoài thì kéo theo thủ tục chuyển dữ liệu xuyên biên
   giới — hồ sơ, đăng ký, và trách nhiệm mà trường chưa làm và không nên phải
   làm chỉ để chạy một sổ liên lạc.
2. **Tên miền và tài khoản máy chủ phải đứng tên trường**, không phải tên cá
   nhân của ai. Người làm phần mềm nghỉ việc thì trường vẫn phải vào được.

> **Mục N7 của `docs/TIEN-DO.md` đang chờ nhà trường:** đăng ký VPS trong nước
> và một tên miền. Khoảng 3–6 triệu đồng một năm cho cả hai app. Chưa có hai
> thứ đó thì phần lệnh cụ thể bên dưới (địa chỉ máy, tên miền, chứng chỉ HTTPS)
> chưa viết ra được, vì viết ra cũng chỉ là đoán.

---

## Bốn câu hay hỏi nhất khi sắp đẩy lên VPS

Gom ở đây vì bốn câu này lặp lại mỗi lần có người mới vào việc. Phần chi tiết
nằm ở các mục đánh số bên dưới; đây là bản trả lời ngắn.

### "App có chạy được trên VPS không, hay phải sửa mã trước?"

**Chạy được. Không phải sửa một dòng mã nào.** Máy chủ chỉ hỏi đúng một câu:
*dữ liệu của trường để ở đâu?*

Mặc định nó để ở `./data`, tức **nằm trong thư mục mã nguồn**. Trên máy nghịch
thì không sao. Trên máy thật (`NODE_ENV=production`) thì máy chủ **từ chối khởi
động** — và đó là **cố ý**, không phải lỗi:

> Máy chủ thật cập nhật app bằng `git pull`. Dữ liệu nằm trong kho mã thì chỉ
> cần một lần `git add -A` theo thói quen là **ảnh khuôn mặt trẻ và hồ sơ sức
> khoẻ lên GitHub**. Lộ rồi thì viết lại lịch sử git cũng không thu lại được.

Cách qua cửa đó là **đặt đúng một biến**, và chính câu báo lỗi trên màn hình in
ra tên biến kèm lệnh chép được luôn:

```bash
sudo mkdir -p /var/lib/casa-mamnon
sudo chown "$USER" /var/lib/casa-mamnon
sudo chmod 700 /var/lib/casa-mamnon      # chỉ tài khoản chạy app đọc được hồ sơ, ảnh của bé
DATA_DIR=/var/lib/casa-mamnon npm start
```

### "Múi giờ sửa thế nào?"

```bash
sudo timedatectl set-timezone Asia/Ho_Chi_Minh
timedatectl                      # xem lại: phải thấy "Asia/Ho_Chi_Minh (+07)"
```

Một lệnh, làm một lần, không cần khởi động lại app. Chi tiết ở **mục 2**.

### "Tạo tài khoản quản trị thế nào?"

```bash
DATA_DIR=/var/lib/casa-mamnon npm run create-admin "Nguyễn Thị Hiệu Trưởng" hieutruong
```

Lệnh in ra **một mật khẩu tạm — chép lại ngay**, lần đăng nhập đầu app bắt đổi.
Phải làm **trước** khi bật dịch vụ; lý do ở **mục 3**.

### "Sao lưu làm tiếp thế nào?"

```bash
DATA_DIR=/var/lib/casa-mamnon npm run backup         # chạy thử một lần
DATA_DIR=/var/lib/casa-mamnon npm run backup:list    # xem có ra tệp không
DATA_DIR=/var/lib/casa-mamnon npm run restore:check  # THỬ KHÔI PHỤC — đừng bỏ
```

Rồi đặt lịch hằng đêm (`crontab -e`):

```
0 2 * * * cd /opt/casa-mamnon && DATA_DIR=/var/lib/casa-mamnon /usr/bin/node scripts/backup.js >> /var/lib/casa-mamnon/backup.log 2>&1
```

Giờ 2 giờ sáng chỉ đúng **sau khi** đã làm mục múi giờ ở trên. Chi tiết và bản
sao ra ổ ngoài ở **mục 4**.

### Soát lại bất cứ lúc nào

```bash
DATA_DIR=/var/lib/casa-mamnon npm run kiem-tra-may-chu
```

Nó liệt kê đúng bốn mục trên và nói rõ mục nào chưa đạt. Mục tiêu là **0 mục
cần sửa** trước khi cho trường bấm thử.

---

## Phần KHÔNG phụ thuộc vào chọn máy chủ nào

Năm mục dưới đây đúng với mọi VPS Linux, và cũng đúng nếu trường chạy trên một
máy tính để bàn trong phòng hành chính.

### 1. Thư mục dữ liệu phải nằm NGOÀI kho mã

```bash
sudo mkdir -p /var/lib/casa-mamnon
sudo chown "$USER" /var/lib/casa-mamnon
sudo chmod 700 /var/lib/casa-mamnon      # chỉ tài khoản chạy app đọc được hồ sơ, ảnh của bé
```

Rồi mọi lệnh đều chạy kèm `DATA_DIR=/var/lib/casa-mamnon`.

**Vì sao đây là mục số 1, không phải mục cuối:** mặc định `DATA_DIR` là `./data`
nằm ngay trong kho mã. Để nguyên là ảnh khuôn mặt trẻ và cơ sở dữ liệu nằm cạnh
mã nguồn — chỉ cần một lần `git add -A` sơ ý là hồ sơ trẻ lên GitHub, và **lộ
rồi thì viết lại lịch sử git cũng không thu lại được**.

Máy chủ tự canh chỗ này: chạy với `NODE_ENV=production` mà dữ liệu vẫn nằm
trong kho mã thì nó **DỪNG trước khi mở cổng**, không chỉ ghi một dòng log.

### 2. Múi giờ máy chủ phải là giờ Việt Nam

```bash
sudo timedatectl set-timezone Asia/Ho_Chi_Minh
timedatectl                      # phải thấy "Asia/Ho_Chi_Minh (+07)"
```

**Vì sao đây là một mục riêng chứ không phải chuyện vặt về cấu hình máy:** VPS
thuê về gần như luôn đặt sẵn **UTC**, lệch giờ Việt Nam **7 tiếng**, và cái
lệch đó hỏng hai thứ theo kiểu không ai nhận ra ngay.

- **Lịch sao lưu chạy sai giờ.** Dòng cron `0 2 * * *` mà trường đọc là "2 giờ
  sáng" thì trên máy UTC là **9 giờ sáng giờ Việt Nam** — tức sao lưu chạy giữa
  lúc cô đang điểm danh và đăng ảnh, đúng lúc máy bận nhất.
- **Mọi dấu thời gian trong nhật ký lệch 7 tiếng.** Khi cần tra "ai đổi số tài
  khoản lúc mấy giờ", "ai gỡ tấm ảnh này", giờ ghi trong sổ không khớp với giờ
  người ta nhớ. Sổ vận hành mà giờ không tin được thì đúng lúc cần nhất nó vô
  dụng.

Phần **hiện ra màn hình cho cô và phụ huynh** thì đã tự tính theo giờ Việt Nam
từ đợt Đ122 nên không phụ thuộc mục này. Nhưng hai thứ trên thì có.

`npm run kiem-tra-may-chu` soát mục này và báo **CẦN SỬA** nếu máy còn ở UTC.

### 3. Tạo tài khoản quản trị TRƯỚC khi bật dịch vụ

```bash
DATA_DIR=/var/lib/casa-mamnon npm run create-admin "Nguyễn Văn Hiệu" hieutruong
```

Lệnh in ra một mật khẩu tạm — ghi lại, lần đăng nhập đầu app bắt đổi ngay.

**Vì sao phải làm trước:** với `NODE_ENV=production`, cơ sở dữ liệu trống thì
máy chủ **dừng có chủ ý** thay vì tự sinh dữ liệu mẫu. Dữ liệu mẫu kèm
15 tài khoản dùng chung mật khẩu `123456`; sinh chúng ra trên một máy đang mở ra
Internet là tự mở cửa cho người lạ.

Đó cũng là lý do đừng đi đường tắt *"tạm bỏ NODE_ENV=production cho nó lên đã"*.

### 4. Sao lưu phải chạy được TRƯỚC khi có dữ liệu thật

```bash
DATA_DIR=/var/lib/casa-mamnon npm run backup
DATA_DIR=/var/lib/casa-mamnon npm run backup:list
```

Rồi đặt lịch chạy hằng ngày (cron hoặc systemd timer).

**Hai điều dễ làm sai, cả hai đều chỉ lộ ra vào lúc tệ nhất:**

- **Bản sao nằm cùng ổ đĩa với dữ liệu gốc thì không phải là bản sao.** Ổ hỏng
  là mất cả hai cùng lúc. Chạy thêm một lần nữa ra nơi khác:
  `npm run backup -- --out /mnt/o-cung-ngoai/casa-mamnon`, hoặc đặt lịch đồng
  bộ thư mục `backups` ra ổ ngoài / dịch vụ lưu trữ. Script tự in cảnh báo khi
  phát hiện hai chỗ nằm cùng ổ.
- **Ảnh chiếm chỗ, không phải chữ.** Bản kế hoạch dự trù 80–160 GB ảnh cho ba
  cơ sở; bản sao ảnh nằm cùng ổ nên phải cộng thêm phần của nó. Tính dung lượng
  theo con số đó, đừng theo dung lượng cơ sở dữ liệu.

Và **thử khôi phục ít nhất một lần** trước khi trường dùng thật. Một bản sao
chưa từng khôi phục thử là một bản sao chưa biết có dùng được không:

```bash
DATA_DIR=/var/lib/casa-mamnon npm run restore:check
```

`restore.js` từ chối chạy khi máy chủ đang chạy — cố ý, vì khôi phục trong lúc
máy chủ đang ghi là hỏng dữ liệu âm thầm.

### 5. Soát máy chủ sau mỗi lần cập nhật

```bash
DATA_DIR=/var/lib/casa-mamnon npm run kiem-tra-may-chu
```

Nó soát: cơ sở dữ liệu mở được không, **còn tài khoản nào dùng mật khẩu mẫu
không**, thư mục dữ liệu nằm đúng chỗ chưa, bảng phân công cô có khớp không.

---

## Quy trình cập nhật mã (khi đã có máy chủ)

Thứ tự dưới đây quan trọng hơn từng lệnh riêng lẻ:

```bash
# 1. Sao lưu TRƯỚC, luôn luôn
DATA_DIR=/var/lib/casa-mamnon npm run backup

# 2. Lấy mã mới
git pull

# 3. Cài phụ thuộc nếu package.json đổi
npm install --omit=dev

# 4. Chạy bộ kiểm thử trên chính máy đó
npm test

# 5. Khởi động lại dịch vụ
sudo systemctl restart casa-mamnon

# 6. Soát lại
DATA_DIR=/var/lib/casa-mamnon npm run kiem-tra-may-chu
```

**Khởi động lại HAI LẦN liên tiếp và kiểm cả hai lần đều lên được.** Đây là
phép thử cho lược đồ dữ liệu: một câu `ALTER TABLE` viết sai thì lần đầu chạy
được, **lần thứ hai mới chết**.

---

## Triển khai trên VPS đặt tại Việt Nam

Chỗ nào cần nhà trường điền, ghi rõ `<…>`.

> **Chưa thuê máy?** `docs/XIN-BAO-GIA-VPS.md` có sẵn bản yêu cầu chép thẳng gửi
> nhà cung cấp, kèm mười câu phải hỏi rõ trong báo giá và bảng so sánh ba nơi.

Đây là hướng `docs/KE-HOACH.md` chọn, và là hướng duy nhất giữ được dữ liệu trẻ
trong nước theo Nghị định 13/2023.

```bash
# 1. Trên máy chủ mới: đặt múi giờ, rồi tạo thư mục dữ liệu NGOÀI kho mã
#    Múi giờ làm TRƯỚC vì mọi dòng cron bên dưới đọc theo giờ của máy — VPS
#    thuê về gần như luôn là UTC, lệch 7 tiếng (xem mục 2 ở trên).
sudo timedatectl set-timezone Asia/Ho_Chi_Minh
timedatectl                      # phải thấy "Asia/Ho_Chi_Minh (+07)"

sudo mkdir -p /var/lib/casa-mamnon
sudo chown -R $USER:$USER /var/lib/casa-mamnon
sudo chmod 700 /var/lib/casa-mamnon      # chỉ tài khoản chạy app đọc được hồ sơ, ảnh của bé

# 2. Lấy mã về — LUÔN từ `main`, rồi KIỂM SỐ ĐỢT
#
#    LUẬT TỪ 07/10/2026: máy chủ chỉ lấy `main`. Việc làm xong được đưa vào
#    `main` bằng pull request (lần gần nhất: #2, gộp 07/10/2026, Đ117 → Đ232b).
#    Nhánh làm việc là chỗ đang làm dở — không phải chỗ để cài.
#
#    Vì sao ghi LUẬT chứ không ghi "main nay đã đầy đủ": lời dặn cố định ở
#    đây đã sai hai lần. Bản 28/08 dặn lấy nhánh làm việc vì `main` lùi hơn
#    trăm commit; bản 31/08 sửa thành "main đã đầy đủ, clone thẳng" — đúng hôm
#    ấy, và sai lại ngay khi nhánh làm việc dài thêm (16/09 lùi 168 commit,
#    thiếu cả `lib/vietqr.js`). Một câu khẳng định về `main` sẽ cũ đi; một luật
#    "chỉ cài `main`, việc mới vào `main` qua pull request" thì không.
#
#    Nên vẫn ĐO, không tin dòng chữ này — chạy TRƯỚC KHI clone, máy nào cũng được:
#
#      git clone <kho-mã> /tmp/soi && tail -1 /tmp/soi/docs/TIEN-DO.md | cut -c1-60
#
#    Số đợt in ra thấp hơn đợt anh đang chờ thì việc mới CHƯA vào `main`: nhờ
#    người phụ trách kho mã gộp pull request trước. ĐỪNG cài nhánh làm việc lên
#    máy chủ thật để "lấy cho nhanh" — đó là bản chưa ai duyệt.
#
git clone <đường-dẫn-kho-mã> /opt/casa-mamnon
cd /opt/casa-mamnon
npm ci --omit=dev

#    KIỂM LẠI SAU KHI CLONE, một lệnh, trước khi đi tiếp:
#      tail -1 docs/TIEN-DO.md | cut -c1-60
#    Số đợt in ra phải khớp với đợt mới nhất anh đang chờ.

# 3. TẠO TÀI KHOẢN QUẢN TRỊ TRƯỚC KHI BẬT DỊCH VỤ
#    Bước này KHÔNG được đảo xuống sau: xem mục 3 ở trên.
DATA_DIR=/var/lib/casa-mamnon npm run create-admin -- "<họ tên hiệu trưởng>" <tên đăng nhập>
#    → in ra mật khẩu tạm MỘT LẦN. Chép lại.

# 4. Thử sao lưu và KHÔI PHỤC THỬ, trước khi có dữ liệu thật
DATA_DIR=/var/lib/casa-mamnon npm run backup
DATA_DIR=/var/lib/casa-mamnon npm run restore:check

# 5. Dựng dịch vụ tự bật lại
#    Dòng HOST=127.0.0.1 để app CHỈ nghe trên chính máy này; nginx ở bước 8 là
#    cửa duy nhất ra Internet. Thiếu dòng đó app nghe ở mọi địa chỉ của máy, và
#    ai gõ http://<IP>:3000 là vào thẳng app bằng kết nối KHÔNG mã hoá, vòng
#    qua HTTPS.
sudo tee /etc/systemd/system/casa-mamnon.service >/dev/null <<'UNIT'
[Unit]
Description=CASA Mam non
After=network.target

[Service]
Type=simple
User=<người-chạy>
WorkingDirectory=/opt/casa-mamnon
Environment=NODE_ENV=production
Environment=DATA_DIR=/var/lib/casa-mamnon
Environment=PORT=3000
Environment=HOST=127.0.0.1
# Tệp app tạo ra (CSDL, ảnh, sao lưu) chỉ tài khoản chạy app đọc được.
UMask=0077
ExecStart=/usr/bin/node server.js
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
UNIT
sudo systemctl daemon-reload
sudo systemctl enable --now casa-mamnon
curl -s http://127.0.0.1:3000/healthz     # chờ vài giây rồi gõ; phải in ra {"ok":true}

# 6. Sao lưu hằng đêm + MỘT BẢN RA Ổ NGOÀI
#    Bản ra ổ ngoài là bản cứu được khi ổ máy chủ hỏng. Xem docs/SAO-LUU.md.
crontab -e
# 0 2 * * * cd /opt/casa-mamnon && DATA_DIR=/var/lib/casa-mamnon /usr/bin/node scripts/backup.js >> /var/lib/casa-mamnon/backup.log 2>&1
# 0 3 * * 0 cd /opt/casa-mamnon && DATA_DIR=/var/lib/casa-mamnon /usr/bin/node scripts/backup.js --out <ổ-ngoài> >> /var/lib/casa-mamnon/backup.log 2>&1

# 7. Soát lại — MỘT LẦN NGAY BÂY GIỜ, VÀ MỖI TUẦN MỘT LẦN SAU ĐÓ
#
#    Chạy tay lúc này để biết máy vừa dựng đã đúng chưa. Nhưng thứ bộ soát này
#    bắt được — lịch sao lưu ngừng chạy, bản sao mới nhất đã 3 ngày tuổi, ổ đĩa
#    sắp đầy, chứng chỉ HTTPS sắp hết hạn — đều là những thứ HỎNG DẦN trong im
#    lặng nhiều tuần sau ngày cài. Không đặt lịch thì nó chỉ soát đúng cái ngày
#    mà mọi thứ chắc chắn đang tốt.
DATA_DIR=/var/lib/casa-mamnon npm run kiem-tra-may-chu

crontab -e
# 0 7 * * 1 cd /opt/casa-mamnon && DATA_DIR=/var/lib/casa-mamnon /usr/bin/node scripts/kiem-tra-may-chu.js >> /var/lib/casa-mamnon/soat-may-chu.log 2>&1
```

**Đọc kết quả soát ở đâu.** Dòng cron trên ghi vào
`/var/lib/casa-mamnon/soat-may-chu.log`, cùng thư mục với `backup.log` — thư
mục mà bước 1 đã cấp quyền ghi cho tài khoản chạy dịch vụ. Sáng thứ Hai mở tệp
đó ra xem có dòng `CẦN SỬA` nào không:

```bash
grep "CẦN SỬA" /var/lib/casa-mamnon/soat-may-chu.log | tail -20
```

### HTTPS, nén và tường lửa — xong cả ba rồi mới mở cho người dùng

Không có HTTPS thì app không cài được lên màn hình chính và không mở được lúc
mất mạng — xem mục 1 của `docs/PHEP-THU-DIEN-THOAI.md`. Bước 9 của
`docs/CAI-DAT-VPS.docx` ghi cùng các lệnh dưới đây, kèm bảng kiểm.

**Chọn MỘT trong hai cửa trước app: Caddy (cách A) hoặc nginx + certbot (cách B).**
Máy InterData đang chạy thật dùng **Caddy** (tự xin và tự gia hạn chứng chỉ, cấu
hình ngắn) — làm cách A ngay dưới, rồi **bỏ qua bước 8** trong khối lệnh phía sau
(bước 8 là cách B) và làm tiếp bước 9, 10 như nhau.

#### Cách A — Caddy (máy thật đang dùng)

```bash
# Cài Caddy từ kho chính thức (một lần)
sudo apt install -y debian-keyring debian-archive-keyring apt-transport-https curl
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list
sudo apt update && sudo apt install -y caddy

sudo cp /etc/caddy/Caddyfile /etc/caddy/Caddyfile.cu-$(date +%Y%m%d) 2>/dev/null || true
sudo tee /etc/caddy/Caddyfile >/dev/null <<'CADDY'
<tên-miền-của-trường> {
    # Nén chữ (JS, CSS, JSON) trước khi gửi về điện thoại. Màn của văn phòng,
    # ban giám hiệu nhận 300 KB JSON mỗi lần mở app; nén còn khoảng một phần năm.
    # Caddy tự bỏ qua ảnh, video đã nén sẵn.
    encode zstd gzip

    # Tiêu đề bảo mật (CSP, X-Frame-Options, nosniff, Referrer-Policy, HSTS) do
    # chính app đặt — đừng đặt lặp ở đây. Chỉ giấu tên phần mềm máy chủ.
    header -Server

    # Nhật ký truy cập để tra cứu khi có sự cố: giữ 30 ngày. Có địa chỉ mạng của
    # người dùng — kể trong văn bản thông báo xử lý dữ liệu gửi phụ huynh.
    log {
        output file /var/log/caddy/casa-mamnon-truy-cap.log {
            roll_size 50MiB
            roll_keep 20
            roll_keep_for 720h
        }
    }

    reverse_proxy 127.0.0.1:3000
}
CADDY
sudo caddy validate --config /etc/caddy/Caddyfile && sudo systemctl reload caddy

#    Kiểm: ổ khoá lên, có nén, có nhật ký
curl -sI https://<tên-miền-của-trường>/healthz | head -1          # HTTP/2 200
curl -s -o /dev/null -D - -H 'Accept-Encoding: gzip' \
  https://<tên-miền-của-trường>/js/app.js | grep -i content-encoding   # content-encoding: gzip (hoặc zstd)
sudo tail -2 /var/log/caddy/casa-mamnon-truy-cap.log
```

Máy dùng chung với app khác (casa-lead) thì giữ nguyên khối của app kia trong
cùng tệp, chỉ thêm hoặc sửa khối của casa-mamnon. Lỗi chứng chỉ: `sudo journalctl -u
caddy -n 30 --no-pager` — gần như luôn là tên miền chưa trỏ đúng IP hoặc cổng 80/443
chưa mở. Có Caddy đứng trước thì **giữ `TRUST_PROXY` mặc định** (xem
`docs/CAP-NHAT-MAY-CHU.md`).

#### Cách B — nginx + certbot

Khối lệnh dưới đây (bước 8). Bước 9 (buộc HTTPS) và bước 10 (tường lửa) làm cho
cả hai cách.

```bash
# 8. nginx đứng trước app: HTTPS và nén
sudo apt install -y nginx

sudo tee /etc/nginx/sites-available/casa-mamnon >/dev/null <<'CONF'
server {
    server_name <tên-miền-của-trường>;
    client_max_body_size 20M;

    # Nén chữ trước khi gửi về điện thoại. KHÔNG ghi loại ảnh nào vào đây: ảnh
    # đã nén sẵn, nén lần nữa chỉ tốn máy. text/html thì nginx tự nén khi đã
    # "gzip on", ghi thêm vào là nginx cảnh báo trùng.
    gzip on;
    gzip_vary on;
    gzip_proxied any;
    gzip_min_length 1024;
    gzip_types text/css text/javascript application/javascript application/json application/manifest+json image/svg+xml text/plain;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
CONF

sudo ln -sf /etc/nginx/sites-available/casa-mamnon /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx

#    Chứng chỉ HTTPS miễn phí, tự gia hạn
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d <tên-miền-của-trường>

#    Kiểm nén — phải in ra dòng "content-encoding: gzip".
#    Dùng đúng lệnh này, đừng đổi sang `curl -I`: nginx không nén câu hỏi HEAD.
curl -s -o /dev/null -D - -H 'Accept-Encoding: gzip' \
  https://<tên-miền-của-trường>/js/app.js | grep -i content-encoding

# 9. Buộc HTTPS — chỉ SAU KHI ổ khoá đã lên
sudo sed -i "/Environment=PORT=/a Environment=FORCE_HTTPS=1" \
  /etc/systemd/system/casa-mamnon.service
sudo systemctl daemon-reload
sudo systemctl restart casa-mamnon
systemctl show casa-mamnon -p Environment   # phải thấy HOST=127.0.0.1 và FORCE_HTTPS=1

#    Từ đây `curl http://127.0.0.1:3000/healthz` trên máy chủ trả 308 (chuyển
#    sang https) — đó là app làm đúng. Muốn hỏi thẳng app thì gửi kèm header
#    mà nginx vẫn gửi:
curl -s -H 'X-Forwarded-Proto: https' http://127.0.0.1:3000/healthz   # {"ok":true}

# 10. Tường lửa: chỉ mở 22 (SSH), 80 và 443 (nginx)
#     SSH của máy chạy cổng KHÁC 22 thì mở đúng cổng đó trước khi `ufw enable`,
#     không thì tự khoá mình ngoài cửa.
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status verbose
```

Rồi **từ một máy KHÁC** (máy tính ở nhà, không phải phiên SSH đang mở), kiểm
rằng cổng của app **không** vào được từ ngoài:

```bash
curl -m 5 http://<địa-chỉ-IP-máy-chủ>:3000/healthz ; echo "mã thoát: $?"
# ĐÚNG: không in ra {"ok":true}, mã thoát khác 0 (7 = bị từ chối, 28 = hết giờ chờ).
# SAI:  in ra {"ok":true} — cổng 3000 đang mở ra Internet. Xem lại dòng HOST ở
#       bước 5 và `sudo ufw status`.

curl -s -o /dev/null -w '%{http_code}\n' https://<tên-miền-của-trường>/healthz   # phải ra 200
```

**Vì sao cần cả `HOST=127.0.0.1` lẫn tường lửa.** Hai chốt cho cùng một cửa:
không đặt `HOST` thì app nghe ở `0.0.0.0`, và chỉ còn tường lửa đứng giữa
Internet với một cổng không mã hoá — một lần `ufw disable` lúc gỡ rối là mở
toang. Đặt `HOST` rồi thì tường lửa có tắt nhầm, cổng 3000 vẫn không ai ngoài
máy chạm tới được. Nhà cung cấp VPS thường có thêm tường lửa ở trang quản trị:
ở đó cũng chỉ mở ba cổng trên.

**Vì sao danh sách `gzip_types` có `text/javascript`.** App gửi tệp `.js` với
loại `text/javascript`; chỉ ghi `application/javascript` như nhiều mẫu trên mạng
là không tệp mã nào được nén, mà nginx không báo gì.

Muốn xem app chạy khi chưa có máy chủ: dùng `npm run ban-thu` trên máy của mình
(xem `docs/PHEP-THU-DIEN-THOAI.md`).

---

## Vận hành sau khi cài: nhật ký hệ thống, giám sát, cập nhật

Bốn việc làm một lần ngay sau khi cài, trước ngày phát tài khoản. Lệnh đầy đủ ở
`docs/DUA-VAO-DUNG.md`:

| Việc | Vì sao | Ở đâu |
|---|---|---|
| **Giám sát** mỗi 5 phút (`scripts/canh-may.js`, systemd timer): `/healthz`, % ổ, tuổi bản sao, ffmpeg; báo người trực qua Telegram hoặc thư | Không có gì báo ra ngoài khi app chết, ổ đầy hay sao lưu ngừng | mục A6 |
| **Giới hạn journald** (`SystemMaxUse=500M`) | Nhật ký của app, Caddy, bộ canh không có trần thì lấy tới 10% ổ | mục B2 |
| **Xoay vòng** `backup.log`, `soat-may-chu.log` (logrotate) | Hai tệp chỉ có tăng | mục B3 |
| **Cập nhật bảo mật tự động** (`unattended-upgrades`, tự khởi động lại 03:30) | Máy mở ra Internet; app tự bật lại vì dịch vụ đã `enable` | mục B4 |

Giới hạn journald, chép được ngay:

```bash
sudo mkdir -p /etc/systemd/journald.conf.d
printf '[Journal]\nSystemMaxUse=500M\nMaxRetentionSec=3month\n' | sudo tee /etc/systemd/journald.conf.d/casa.conf
sudo systemctl restart systemd-journald && journalctl --disk-usage
```

Cập nhật mã trên máy đang chạy: dùng `scripts/cap-nhat-may-chu.sh` (sao lưu trước,
cài thư viện vào thư mục tạm, kiểm `/healthz` sau khi khởi động lại, hỏng thì tự quay
lui) — cách cài ở `docs/MAY-CHU-THU-INTERDATA.md`, mục 2.

---

## Còn thiếu gì trong tài liệu này

Ghi ra đây thay vì để người đọc tự phát hiện:

| Phần | Vì sao chưa viết |
|---|---|
| Tên miền, địa chỉ IP, chứng chỉ HTTPS cụ thể | Chờ N7 — nhà trường chưa đăng ký. Đây là chỗ **thật sự** phải chờ, khác với quy trình ở trên |
| Hồ sơ đánh giá tác động theo Điều 24 NĐ 13/2023 | Cần phần mô tả kỹ thuật viết cùng nhà trường, chưa làm |
