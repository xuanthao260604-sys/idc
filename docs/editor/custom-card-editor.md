# U1b — editor quái thường và ảnh thật

Ngày 12/12/2026, kế thừa U1a `a20d846`. Mốc này thêm ứng dụng editor
riêng, không thay catalog official/deck A/B hoặc bật custom gameplay.
Chain C1–C4 giữ phạm vi đã nghiệm thu. W1 Windows 11 desktop còn ở sau U1.

## Chạy và dùng

Cài dependency theo lockfile (`npm ci`), rồi `npm run editor`.
Mặc định mở trên máy này ở `http://127.0.0.1:3001`; `YGO_EDITOR_PORT`
đổi cổng 1–65535, `YGO_EDITOR_DIR` là thư mục dữ liệu cấu hình khi startup.
Mặc định `.ygo-local/editor` tách khỏi `.ygo-local/decks` và Git bỏ qua.
Sao lưu cả thư mục editor hoặc dùng bundle đã xuất; chỉ copy project JSON
không mang theo byte ảnh. Đây là server loopback local, không phải dịch vụ
online/auth. Editor CLI kiểm tệp UI và frame hiện có trước listen,
không dùng cwd để tìm assets.

1. Tạo dự án/lá mới; sửa tên, thuộc tính, race, sao, ATK/DEF và mô tả.
   Tên/mô tả là text, không HTML/script hoặc mô tả hiệu ứng được thực thi.
2. Chọn ảnh thật, chọn quyền do người dùng khai báo. Preview dùng nguyên
   frame quái thường/mặt sau đã có; normalize ảnh không sửa frame gốc.
3. Nhân bản tạo ID mới; xóa/bỏ ảnh chỉ đổi draft. Tìm tên/nội dung không
   thay dữ liệu; tạo/nhân bản xóa bộ lọc để lá mới hiện trong danh sách.
4. Bấm **Lưu dự án** để commit; status phân biệt draft/chưa lưu/đã lưu.
   Lưu giữ lá đang chọn, không nhảy về lá đầu. Input không tự lưu.
5. **Xuất bản đã lưu** xuất JSON bundle có byte PNG thật. Nút chỉ mở khi
   không còn thay đổi chưa lưu; dự án chưa save không được xuất như bản lưu.
6. Nhập bundle hợp lệ mở preview thông tin trước; Hủy/Escape giữ draft.
   **Mở bản nhập** cần xác nhận bỏ draft cũ nếu có, rồi chỉ tạo draft chứ
   chưa ghi JSON dự án. Foreign projectId mở project riêng, không đè project
   đang mở; revision của file nhập không thay clock save local.
7. **Tải bản lưu** hỏi trước khi bỏ thay đổi. **Kiểm tra lưu** đọc file thực
   sau mất phản hồi: nếu nội dung khớp yêu cầu thì xác nhận đã lưu; nếu
   khác thì giữ draft. Không tự gửi lại save hoặc nhận success giả. Kiểm tra lưu làm mới phiên
   sau server restart mà không tải lại trang hoặc bỏ bản nháp.

Nếu tải editor ban đầu lỗi, các nút sửa/lưu vẫn khóa và có **Thử lại mở
editor**; chưa ghi dữ liệu trước khi mở được dự án.

Điều khiển dùng nút/form HTML tiêu chuẩn, Tab/Enter và focus rõ; layout
1440 px/390 px được kiểm. Trường hợp dự án có title trùng nhau chưa có
trình quản lý/đổi tên file toàn cục; title sửa trong chính project. Chưa
có undo/redo nhiều bước, resize/crop thủ công hoặc thay đổi frame/back.

## Dữ liệu, ảnh và bảo toàn

Store U1a vẫn nguyên API/schema, 43 ca cũ giữ nguyên. Server quản lý
`projects/<UUID>/custom-project.json`, luôn sinh/kiểm UUID chữ thường;
không dùng tên file, URL hoặc đường dẫn lấy từ JSON nhập. GET không tự
đăng ký project lạ; chỉ New/Open có chủ ý tạo context mới. Không tự tạo
file project trước Save. Thiếu/hỏng JSON hoặc ảnh đã tham chiếu làm lỗi
rõ ràng, giữ file; fresh reload không thay snapshot đã lưu bằng project
rỗng nếu file bị xóa ngoài editor. Restart đọc dự án/ảnh từ disk.

`sharp@0.35.6` được pin cùng các binary platform trong package-lock, chạy
Node 24 trên Linux/Windows CI. Mỗi ảnh nguồn tối đa 8 MiB, cạnh 8192 và
16*1024*1024 pixel, PNG/JPEG/WebP tĩnh. Kiểm format từ decoder thay vì đuôi
file/MIME khai báo; reject SVG/GIF, WebP nhiều frame, truncated/corrupt và quá
pixel. Decode pixel thật, xoay EXIF rồi xuất PNG bỏ metadata nguồn; PNG
kết quả vẫn tối đa 8 MiB. Không tải ảnh từ URL hoặc đọc path do client gửi.

Metadata do server tính: MIME PNG, width/height, byte length, SHA-256 và
asset UUID ổn định từ hash. Ảnh lưu bất biến `assets/<sha256>.png` qua
temp/sync/hard-link độc quyền; file đã có phải đúng byte, không overwrite
cache hỏng. Metadata-only hoặc ảnh thiếu/sai hash/kích thước bị chặn trước
save/preview/export. Quyền sử dụng là khai báo của người dùng, không phải
kết luận kiểm chứng bản quyền.

Save chỉ giữ metadata ảnh đang được card tham chiếu; bỏ/thay ảnh không
xóa file cache dùng chung hoặc ảnh của project khác. Upload/import có thể
để lại cache chưa được Save sau khi Hủy/lỗi; cache không phải project đã
lưu. **Chưa tự garbage-collect cache** để tránh xóa nhầm shared assets;
không có endpoint duyệt/xóa file tùy ý. Đây là giới hạn storage đã biết,
không giả định Hủy sẽ xóa file cache hay commit project.

Bundle `{schemaVersion:1,kind:'ygo-custom-project',project,images}` có
base64 PNG khớp từng metadata. Tổng ảnh project tối đa 24 MiB; bundle tối
đa 40 MiB, metadata project vẫn theo 2 MiB U1a. Kiểm đủ ảnh/unique hash,
base64 canonical, decode/hash/dimensions trước nhận. Import PNG bundle
được verify rồi giữ byte, không re-encode để đổi hash giữa OS. Có fixture
PNG/bundle tạo trên Linux để cả Linux/Windows đọc/roundtrip cùng byte.
JSON U1a metadata-only có thể dùng khi mở như thư viện; editor U1b nhận
bundle kèm ảnh, không tự đoán byte ảnh từ URI hay metadata U1a.

API local kiểm Host/Origin và token cùng origin cho POST, strict schema và
body limits; không nhận frame/review/handler runtime. API không có quyền
sửa catalog/deck game. UI giữ draft khi request lỗi/409; user có thể đọc
bản lưu để so sau đó chọn tải. Khóa/revision/temp/rename của project vẫn
là U1a; token không được công bố là auth cho nhiều người chơi qua mạng.

## Kiểm chứng và điểm dừng

**U1b đạt trong phạm vi editor quái thường và ảnh thật nêu trên.**
Chưa có gameplay custom, template activation hoặc thay toàn bộ nội dung U2.
Code `d56c7abdaca8da505012d592842c5b47b2dc0864` tại [CI 48933785768](https://github.com/xuanthao260604-sys/idc/actions/runs/48933785768), attempt 1.
Ubuntu job `150502133460`, Windows job `150502133170` completed/success;
đã đọc log checkout khớp SHA ở cả hai job. Ubuntu đạt **7032/7032 test/78
file**, typecheck, cards:check/build, vanilla/mixed smoke. Local đạt cùng
**7032/7032 test/78 file**, typecheck/build, cards:check và hai smoke.
UI bootstrap retry là sửa JS/HTML; bộ unit/HTTP local và targeted 25 ca
không đổi sau sửa đó, browser cuối đã chạy toàn luồng với source sửa.

25 ca mới kiểm decode PNG/JPEG/WebP, EXIF rotation/metadata stripping,
dedup/cache hash, truncated/false metadata, pixel/byte limit, GIF/WebP
animated rejection, bundle portable/invalid/missing/duplicate images,
HTTP token/Origin/Host/UUID/path guards, no auto-save, IO/restart corruption
và missing project reload. Fixture PNG/bundle được tạo từ Linux, cả
Windows/Linux đọc/export giữ đúng byte PNG đó. 43 ca U1a giữ nguyên; tổng
77 suite cũ giữ số ca, 163 migration/142 golden giữ nguyên, không tái sinh.

Một journey browser mới `tools/custom-card-editor-browser.mjs` chạy CLI
Node thật ba lần trên cwd/path Unicode, DOM/UI/HTTP thật, 1440/390 px.
Cả Linux và Windows kiểm CRUD, ảnh JPEG decode/normalize/preview, bỏ rồi
đính lại ảnh không tự Save, filter/new card, text không thành HTML,
boot-read failure/retry, save mất phản hồi, save offline/409, cancel giữ
draft, xuất file download có byte PNG, nhập lỗi/cancel/foreign project,
revision local, restart và draft giữ qua server restart rồi kiểm/lưu,
Ctrl+A/nhập text/Enter và file deck cạnh bên. CLI restart đầu có reload
trang; restart thứ hai giữ nguyên trang/draft và làm mới phiên qua nút
Kiểm tra lưu. Writer cạnh bên trong ca conflict được mô phỏng qua HTTP,
không gọi là hai cửa sổ UI riêng. Toàn suite có kiểm hai store filesystem.
Một report chứa hai viewport; không tính thành hai journey/report.

Artifact `windows-validation-48933785768-1`, ID `16601025027`;
ZIP SHA-256 khớp metadata GitHub:
`71ffd2566ee7d2d9d0721cffdd535d9cefd2a31bc1298cb94d59725eaf0678fe`.
Report `2026-12-12T05-00-36-108Z-7856/report.json`.
Windows win32/x64, OS 10.0.26100, Node 24.19.0,
npm 11.17.0, Edg/158.0.4370.61: **7032/7032 test/78 file,
138/138 bước, 127/127 browser report**, runtimeExceptions=0.
Thêm editor JS syntax và một editor browser vào 136 bước cũ; không bỏ
mode game nào hoặc tăng timeout workflow 30 phút.

Đã đọc đủ 138 raw step log, đối chiếu mọi JSON browser/report/expected
count/platform/version/exception. So baseline U1a source `7c3fd60`,
artifact `windows-validation-45779409222-1`: giữ đủ 136 bước và 126 browser
facts cũ khi bỏ riêng browserVersion; capabilities.log nguyên byte.
Baseline là ZIP đã lưu từ U1a, hash khớp metadata đã lưu ngày 26/11
(metadata đó ghi hạn 10/12); không tuyên bố vừa tải lại artifact hết kỳ
retention. Một report editor mới Windows khớp Linux khi bỏ platform/
browserVersion, gồm mọi flag, hai viewport và project revision cuối 3.
Không ghép bằng chứng từ source trước bản sửa bootstrap.

Chu kỳ U1b chạy full unit/HTTP, 25 ca mới và editor browser trên Linux,
không chạy lại bộ 138 bước tổng hợp Linux. 126 mode cũ chạy đầy đủ trong
Windows CI. Không lấy số bước Windows điền thay Linux hoặc dùng report
cũ làm bằng chứng UI mới. Ảnh/screenshot minh họa dùng swatch fixture tự
tạo, không bịa dữ liệu bài official hoặc ảnh người dùng.

Hash cuối xác nhận code engine/protocol/beta UI/server, U1a, test cũ,
dữ liệu/review/evidence, deck nguồn, frame/back/hình cũ và golden nguyên
byte so `a20d846`. Chỉ thêm editor/asset/server/CLI/browser/test/fixture,
script+dependency sharp khóa phiên bản, hai mode validation và tài liệu.
Mọi package-lock entry cũ giữ nguyên; không nâng dependency cũ.
Capability vẫn 112 định nghĩa/95 quái thường/17 hiệu ứng/13 scope; chưa
đếm card draft như card đã triển khai. Không sửa assertion cũ hoặc review.

Lúc kiểm driver đã dùng raw HTTP cho Host guard (fetch tự đặt Host),
phân biệt lỗi driver Enter với UI, và sửa UI giữ lá đang chọn sau Save.
Bootstrap lỗi đã được tái hiện bằng browser rồi sửa disable/retry, không
bỏ ca lỗi. Commit chốt sau CI chỉ tài liệu [skip ci]; evidence code thuộc
`d56c7ab`.

Dừng sau U1b. U1c tiếp theo: pool/deck custom riêng, capability và binding
mẫu hiệu ứng theo definition/revision thật trước khi cho gameplay; U1d
audit còn mở. Cache ảnh orphan chưa tự GC và chưa có crop/undo nhiều bước
như đã ghi rõ; không xóa shared cache hoặc dữ liệu cũ để che giới hạn.
Sau U1 vẫn W1 Windows 11 desktop thực, windows11DesktopVerified=false.
Chưa đóng gói hoặc bàn giao beta.

Sau U1b dừng báo cáo. U1c tiếp theo là pool/deck custom riêng và binding
mẫu hiệu ứng/review/capability theo definition thực; U1d audit U1. Bài
custom trong editor vẫn chưa chơi được; text không thành effect handler.
Không nới pin official hoặc áp bound tám link như luật chung cho custom.
Sau U1 vẫn Windows 11 desktop thực, chưa đóng gói/bàn giao beta.
