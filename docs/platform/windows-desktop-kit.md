# W1.1 — bộ chuẩn bị kiểm Windows 11 desktop

U1 đã chốt tại `1221a10`, product code `e1ae3ab`: 7177 test/84 file,
144 bước/131 browser report Linux/Windows CI. W1 vẫn cần người thao tác
trực tiếp trên Windows 11. Bộ này tạo vùng thử và workspace VS Code;
không phải installer/beta, không tự mở browser, không tự ghi kết quả đạt.
Môi trường làm việc hiện tại vẫn Cloud; chưa truy cập ổ đĩa Windows của người dùng.

## Chuẩn bị khi có máy Windows 11

Mở checkout nhánh work bằng VS Code, cài Node 24 và Git. Dừng khi một
lệnh báo lỗi; giữ các thay đổi local nếu git pull bị chặn.

```powershell
node --version
npm ci
npm run desktop:prepare
```

Hoặc Ctrl+Shift+P → Tasks: Run Task → **W1: prepare isolated desktop session**.
Nếu cần cổng khác, chạy `npm run desktop:prepare -- --port-base 5400`.
Mặc định là 5300–5303; không dừng ứng dụng khác để giải phóng cổng.

Terminal in thư mục mới `artifacts/windows-desktop/<timestamp-UUID>/`:

- `desktop.code-workspace`: mở bằng File → Open Workspace from File.
- `observations.json`: source commit/branch/dirty flag, runtime của máy
  chuẩn bị, đường dẫn dữ liệu và 14 ca thủ công, tất cả `not-run`.
- `data/editor`: fixture v1/v2, ảnh PNG thật, hai bộ deck 40 lá đã pin.
- `data/official-decks`: vùng Save deck thử của beta, ban đầu trống.
- `Chạy thử Việt 雪`: cwd riêng có khoảng trắng/Unicode cho các process.

Không copy dữ liệu cá nhân từ `.ygo-local` vào vùng thử. Tool chỉ seed
fixture đã có trong repo, compile/pin lại theo ảnh và metadata thực;
không sửa fixture nguồn hoặc dữ liệu/review/khung/mặt sau. Mỗi lần prepare
là phiên mới, không ghi đè kết quả cũ. Nếu chuẩn bị lỗi và không có đủ
workspace/observations, giữ lỗi để kiểm, không coi phiên đó là đã sẵn sàng.

Workspace được sinh cho chính máy đang chạy prepare, gồm path Node/source
thật. Khi kiểm Windows phải chạy prepare trên Windows; file sinh trên
Linux không phải bằng chứng Windows và không dùng thay workspace Windows.
Sau khi source thay đổi, prepare phiên mới để tránh gán kết quả cho commit cũ.

## Chạy từng chế độ từ VS Code

Trong workspace vừa mở, Tasks: Run Task chọn từng task; dùng các terminal
riêng, giữ chúng chạy khi chuyển app. Task build dùng Node/TypeScript
trực tiếp; server cũng chạy CLI Node trực tiếp, không qua wrapper kill process.

| Task | URL mặc định | Dữ liệu |
| --- | --- | --- |
| W1: beta | http://127.0.0.1:5300 | official-decks trong phiên thử |
| W1: editor | http://127.0.0.1:5301 | editor trong phiên thử |
| W1: custom | http://127.0.0.1:5302 | cùng editor, pool/deck v1 |
| W1: templates | http://127.0.0.1:5303 | cùng editor, project/deck v2 |

Mở URL bằng Edge/Chrome trên desktop thật. Trong custom chọn project có
nhãn **W1 fixture**, deck đã seed; trong templates chọn project W1 fixture,
bấm Chuẩn bị deck để đọc file pin trước Bắt đầu trận. Ảnh fixture là ảnh
kiểm thử nhỏ, dùng để kiểm pipeline; thử thêm PNG/JPEG/WebP cá nhân chỉ
trong vùng thử. Để kiểm ảnh và dialog native, chọn file qua dialog Windows.

Ctrl+C trong terminal để dừng từng server, rồi chạy lại cùng task để
kiểm dữ liệu Save. Trận RAM cần tạo mới; project/deck đã Save phải còn.
Đừng nhầm dữ liệu nháp chưa Save với bản lưu. Phiên này không dùng các
thư mục `.ygo-local/decks` hoặc `.ygo-local/editor` hiện có.

## Ghi bằng chứng W1

Điền tester, thời gian thao tác, browser/version và từng case trong
`observations.json`. Ghi `pass`, `fail` hoặc `blocked` cùng quan sát và
đường dẫn ảnh/video/log trong thư mục phiên. Không đánh dấu pass cho ca
chưa thực hiện; giữ lỗi để sửa và chạy lại đúng source sau đó.

Ca environment cần winver/ảnh desktop và OS caption, ProductType, build
thật. PowerShell có thể đọc thêm:

```powershell
Get-CimInstance Win32_OperatingSystem | Select-Object Caption, Version, BuildNumber, ProductType
```

`win32`, build 10.0.26100 hoặc CI thành công không tự xác nhận Windows 11
desktop. Root `windows11DesktopVerified` vẫn false trong file chuẩn bị,
kể cả chạy prepare trên Windows CI. Cần đối chiếu bằng chứng thao tác
thực trước khi chốt W1/B1. Không chụp hoặc gửi thông tin đăng nhập cá nhân.

14 ca bao gồm môi trường/source path Unicode, khởi động, gameplay/Chain,
Save deck, editor/ảnh, phục hồi nháp, normal custom, ba mẫu template,
hai app cùng browser, DPI/focus/dialog, Ctrl+C/restart, xung đột cổng
và thu bằng chứng. Cwd Unicode chỉ kiểm cwd; ca source path Unicode
cần checkout nguồn thật trong path có khoảng trắng/Unicode, không mô phỏng
chuỗi Windows trên Linux.

Bộ tự động `npm run validate:platform` vẫn là hồi quy riêng. Có thể chạy
trên máy Windows 11 và giữ report/log, nhưng các thao tác desktop ở trên
vẫn cần ghi nhận thật. Mục này chỉ chuẩn bị W1.1; W1 chưa hoàn tất.
Chưa đóng gói/bàn giao beta; U2 thay toàn bộ nội dung riêng còn ở sau.
