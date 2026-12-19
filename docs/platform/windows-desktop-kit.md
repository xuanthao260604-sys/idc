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
npm.cmd ci
npm.cmd run desktop:prepare
```

Hoặc Ctrl+Shift+P → Tasks: Run Task → **W1: prepare isolated desktop session**.
Trong PowerShell dùng npm.cmd như trên. Nếu cần cổng khác, chạy
`npm.cmd run desktop:prepare -- --port-base 5400`.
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

Mở URL bằng Edge/Chrome trên desktop thật. Khi kiểm CRUD/import, tạo
project mới để giữ fixture gốc cho các ca chơi. Nếu đã sửa fixture, cần
chuẩn bị lại pool/deck theo UI trước khi chơi bản mới. Trong custom chọn project có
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

## Chốt W1.1 — chuẩn bị công cụ, chưa chạy desktop

Source `b9c73460200c0fe86ce9308dd4a10e18eec1fec5`, [CI 50429252842](https://github.com/xuanthao260604-sys/idc/actions/runs/50429252842)
Ubuntu/Windows đều success và raw log khớp source. **7181 test/85 file**
đạt trên cả hai job, thêm 4 ca kit; 84 suite cũ giữ số ca. Windows đạt
**144 bước/131 browser report**, runtimeExceptions=0. Đã đọc toàn bộ ZIP
report/log và so 131 report baseline source `e1ae3ab`, CI `49819707070`:
facts giữ nguyên khi bỏ riêng browserVersion; capability giống nguyên byte.
Thứ tự và số bước platform không đổi. Không chạy lại full platform Linux
trong chu kỳ này vì app/engine không đổi; unit đầy đủ dùng Ubuntu CI.

Local Linux chạy typecheck/build, 4 ca kit và prepare thật. Workspace sinh
ra đã được dùng khởi động cả 4 CLI từ cwd Unicode: các trang chính trả
200, catalog beta có 112 loại, normal/template thấy fixture. Các process
thử đã dừng; đó là automated smoke Linux, không phải thao tác desktop
hay kiểm Ctrl+C Windows. observations.json không đổi sau smoke, toàn bộ
14 ca vẫn not-run và windows11DesktopVerified=false.

| Bằng chứng Windows CI | Giá trị |
| --- | --- |
| Artifact | `windows-validation-50429252842-1` |
| ID | `17286157967` |
| ZIP SHA-256 | `920e75c04b1089b1ab2365b95ecf7a479970e7fa40ade5a4b9d130abe1d0c7b4` |
| Report | `2026-12-19T02-04-41-102Z-8448/report.json` |
| Runtime | win32/x64, OS 10.0.26100, Node 24.19.0, npm 11.17.0 |
| Browser hồi quy | Edg/159.0.4402.55 |
| Desktop | `windows11DesktopVerified=false` |

Hash từ `1221a10` xác nhận mọi file app/engine/protocol, data/review,
ảnh/khung/mặt sau, store/policy, unit test/fixture cũ, lockfile và workflow
giữ byte. package.json chỉ thêm một script; tài liệu lịch sử được nối
thêm. Không đổi dữ liệu cá nhân hoặc ghi vào ổ đĩa Windows của người dùng.

**W1.1 chuẩn bị đã xong; W1 thực thi desktop còn mở với 14 ca chưa chạy.**
Dừng sau báo cáo. Khi có máy Windows 11, prepare trên chính máy đó và
thu bằng chứng thao tác theo checklist; còn 1–3 ngày công dự kiến cho W1
khi có môi trường, sau đó B1 báo cáo. Chưa đóng gói/bàn giao beta; U2
thay nội dung riêng vẫn ở sau.
