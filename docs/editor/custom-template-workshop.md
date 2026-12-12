# U1c.3c — xưởng project v2 và ba mẫu Phép

Kế thừa backend `488abb1` và báo cáo `a3ae8ee`. Mốc này nối UI vào
schema/policy/binding đã có; không thêm handler, luật Chain hoặc dữ liệu
bài official. Ba mẫu đóng: rút 2 lá, gây 800 sát thương cho đối thủ, hồi
1000 LP cho người kích hoạt. Đây là bài riêng do người dùng tạo; trạng
thái dữ liệu vẫn pending/unverified, không biến thành dữ liệu official.

## Mở xưởng

Chạy `npm run templates`, mở `http://127.0.0.1:3003` trên cùng máy.
`YGO_TEMPLATE_PORT` đổi cổng; `YGO_EDITOR_DIR` chỉ định thư mục dữ liệu
local như editor hiện có. Server chỉ listen loopback. `npm run editor`
và `npm run custom` vẫn là hai luồng v1/quái thường cũ.

Xưởng mới dùng `projects-v2/<UUID>/custom-project.json`, ảnh content-addressed
trong cache dùng chung và deck riêng `play-decks-v2/<UUID>/<poolSHA>/custom-decks.json`.
Không đọc project v2 bằng editor v1, không tự chuyển đổi project v1,
không thay deck A/B official hoặc khung/mặt sau hiện có.

1. Tạo project v2 hoặc chọn nguồn v1 đã lưu để xem tên/số lá rồi xác nhận
   fork. Fork cấp project/card ID mới, giữ ảnh/quyền sử dụng và chỉ tạo
   nháp; chưa ghi file project mới, nguồn v1 giữ nguyên.
2. Thêm quái thường hoặc Phép thường. Loại của một ID không đổi. Với Phép,
   chọn một trong ba mẫu và xem hiệu ứng được sinh riêng; ghi chú người
   dùng không sửa count, amount, handler hoặc quyền runtime. Nhân bản cấp ID mới.
3. Thêm ảnh PNG/JPEG/WebP tĩnh thật, quyền dùng ảnh rồi lưu project.
   Metadata strict và ảnh thực được backend kiểm lại; dữ liệu nhập lỗi
   không ghi đè bản đã lưu. Xóa ảnh chỉ bỏ tham chiếu, không xóa cache.
4. Bấm Chuẩn bị deck để compile bản project đã lưu. Chọn số lượng 0–3,
   ít nhất 40 lá cho mỗi deck; lưu cả hai deck. Không tự sinh deck khởi đầu
   hoặc trộn với catalog official. Đổi project làm đổi pool/pin và cần
   chuẩn bị/lưu deck phù hợp trước khi chơi bản mới.
5. Bắt đầu trận bằng project/pool/policy/deck đã pin. Nếu có trận cũ, cần
   xác nhận thay trận; nonce gameVersion chặn thay một trận đã thay đổi
   sau bước xác nhận. UI bàn đấu hai ghế dùng engine hiện có, ảnh đã kiểm
   được giữ theo snapshot trận. Deck không sửa qua API bàn đấu.

## Giữ bản nháp và phục hồi

Nhập project/deck có bước xem và Hủy/Mở bản nhập; nhập chỉ thành nháp,
không tự lưu. Xuất project gồm PNG bytes thật; deck xuất chứa pin v2 và
policy/binding, không phải danh sách tên suy đoán. Số lượng deck không
hợp lệ chặn lưu/chơi và giữ giá trị đang sửa.

Dự án mới/mở/fork/tải lại/áp dụng bản nhập/rời trang có guard nháp.
Kết nối lại sau lỗi bootstrap không tự tạo project trống. Nút Kết nối
lại kiểm lần lưu project mất phản hồi bằng nội dung canonical, revision
local và retired IDs; các sửa đổi mới hơn lần lưu đó vẫn được giữ.
Kiểm tra bản lưu deck đọc lại bản đã pin, so với nháp; không tự ghi đè
khi khác. Corrupt/missing source/asset hoặc writer khác giữ file/trận cũ.
Sau restart, project đã lưu mở lại qua ID; chuẩn bị deck khôi phục đúng
file pool cũ. Trận chạy trong RAM không được tuyên bố là lưu qua restart.

## Phạm vi kiểm chứng

Thêm năm integration test cho UI opt-in, nguồn fork, ảnh thật, catalog
trận riêng, chặn sửa deck/đọc view không có ghế, và ảnh snapshot khi cache
nguồn hỏng. Hai tham số factory cũ vẫn mặc định headless.

Hành trình browser riêng chạy CLI với thư mục tạm có tên Unicode,
không dùng thư mục dữ liệu thật. Kiểm tạo/fork/sửa ba mẫu, Enter tạo lá,
ảnh thật, bundle download/preview/cancel/apply, mất phản hồi project/deck,
nháp mới hơn lần lưu, số lượng sai, discard cancel, hai viewport 1440/390,
Set và kích hoạt cả ba mẫu ở cả hai ghế qua ít nhất ba lượt tự nhiên,
UI/nhường quyền, đúng delta deck/LP và
ẩn danh tính bài úp đối thủ. Sau đó kiểm snapshot trận và restart
project/deck. Các fixture chỉ dùng tạo nguồn trước khi mở CLI; không sửa
state trận để đạt kết quả. Full platform thêm hai bước và một report.

Bằng chứng Linux/Windows cùng source và đối chiếu artifact sẽ được ghi
sau khi run hoàn tất. Chưa chốt mốc bằng riêng việc có UI hoặc cấu hình CI.
Windows 11 desktop thực vẫn chưa kiểm. U1d audit toàn U1 còn ở sau;
chưa đóng gói hoặc bàn giao beta.
