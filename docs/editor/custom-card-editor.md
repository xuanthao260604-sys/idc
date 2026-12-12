# U1b — editor quái thường và ảnh thật

Ngày 12/12/2026, kế thừa U1a `a20d846`. Mốc này thêm ứng dụng editor
riêng, không thay catalog official/deck A/B hoặc bật custom gameplay.
Chain C1–C4 giữ phạm vi đã nghiệm thu. W1 Windows 11 desktop còn ở sau U1.

## Chạy và dùng

Cài dependency theo lockfile (`npm ci`), rồi `npm run editor`.
Mặc định mở trên máy này ở `http://127.0.0.1:3001`; `YGO_EDITOR_PORT`
đổi cổng 1–65535, `YGO_EDITOR_DIR` là thư mục dữ liệu cấu hình khi startup.
Mặc định `.ygo-local/editor` tách khỏi `.ygo-local/decks` và Git bỏ qua.
Đây là server loopback local, không phải dịch vụ online/auth. Editor CLI
kiểm tệp UI và frame hiện có trước listen, không dùng cwd để tìm assets.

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
file/MIME khai báo; reject SVG/GIF, ảnh động, truncated/corrupt và quá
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

Đang chốt regression và CI/artifact đúng source; chưa nghiệm thu U1b.

Sau U1b dừng báo cáo. U1c tiếp theo là pool/deck custom riêng và binding
mẫu hiệu ứng/review/capability theo definition thực; U1d audit U1. Bài
custom trong editor vẫn chưa chơi được; text không thành effect handler.
Không nới pin official hoặc áp bound tám link như luật chung cho custom.
Sau U1 vẫn Windows 11 desktop thực, chưa đóng gói/bàn giao beta.
