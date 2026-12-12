# U1c.2 — phòng custom và bàn đấu quái thường

Ngày 12/12/2026, kế thừa `3f3050b` và [U1c.1](custom-normal-pool.md).
Ứng dụng riêng opt-in; pool official, review Chain và dữ liệu bài giữ nguyên.
Chỉ quái thường custom. Mô tả không thành hiệu ứng; chưa có template U1c.3.

## Chạy và dùng

Node 24, `npm ci`, rồi `npm run editor` để tạo và lưu project/ảnh.
Chạy thêm `npm run custom`, mở trên máy này ở `http://127.0.0.1:3002`.
`YGO_CUSTOM_PORT` đổi cổng; `YGO_EDITOR_DIR` dùng cùng thư mục dữ liệu của
editor, mặc định `.ygo-local/editor`. CLI chỉ listen 127.0.0.1, dùng được
cwd Unicode/khoảng trắng; không tự mở browser hoặc công khai server.

1. Chọn project đã lưu và bấm **Mở pool**. Đọc/verify đủ ảnh trước khi
   nhận snapshot. Project/ảnh/deck lỗi giữ nguyên file và context/trận cũ.
2. Nhập số bản sao A/B từ 0–3. Nút **Chọn 3 mỗi lá** là thao tác có chủ ý
   vào draft, không tự sinh starter hoặc tự lưu. Mỗi deck cần ít nhất 40;
   project ít hơn 14 tên khác nhau không đủ để xây deck hợp lệ. Không áp
   trần 60 lá mới. Quantity sai khóa lưu/tạo trận, không gửi bản khác UI.
3. **Lưu hai deck** commit chung bằng store U1c.1. Cancel, request lỗi,
   conflict hoặc mất phản hồi giữ draft. **Kiểm tra lưu** chỉ đọc/so bản
   đã lưu, không tự gửi lại save; **Tải bản lưu** xác nhận bỏ draft.
4. **Xuất bản đã lưu** xuất hai deck có pin của đúng pool khi draft sạch.
   Nhập file kiểm đầy đủ pool/revision/hash, hỏi trước áp vào draft, vẫn
   cần Save. Không nhận file deck official hoặc tự rebase pool cũ.
5. **Tạo trận** chỉ khi có hai deck đã lưu/draft sạch; kiểm lại project,
   ảnh và file deck, cần xác nhận bỏ trận hiện có. Chọn ghế A/B rồi chơi
   bằng UI/engine/adapter hiện có: Summon/Set/tribute, đổi tư thế, battle,
   phase, hand limit, concession và new game trong phạm vi core.

Bàn đấu có nhãn CUSTOM, dùng đúng frame/back cũ và ảnh PNG đã verify,
giữ kín tay và ảnh/danh tính quái úp đối thủ. Cookie `ygo_custom` tách
`ygo_beta`. Xây deck trong bàn đấu custom được khóa cả UI và endpoint;
dùng liên kết **Phòng custom** để sửa/nhập/xuất hai deck trước trận.
Phòng này là công cụ chuẩn bị hai deck hotseat, không phải màn riêng tư
theo ghế. `/api/deck*` bị khóa trong ứng dụng này; `/api/view` vẫn giữ
kín thông tin như engine hiện có. API phòng chuẩn bị trả cả hai deck,
không được coi là dữ liệu riêng tư theo ghế hoặc phân quyền online.

Save trong phòng không thay trận đang chơi. **Trận mới** trên bàn đấu dùng
lại deck lúc trận đó được tạo; muốn dùng bản deck mới, về phòng rồi bấm
Tạo trận. Một server chỉ mở một pool/trận tại một thời điểm. Đổi pool có
xác nhận đóng trận; version guard chặn lệnh từ cửa sổ lobby cũ. API lobby
serialize read/check/open/save/start và có token, Host/Origin/body guards.
Đây là loopback hotseat, không phải online/auth.

## Snapshot và bảo toàn

Deck nằm ở `play-decks/<projectUUID>/<poolSHA256>/custom-decks.json`
trong thư mục editor. UUID/hash do server kiểm/sinh từ nội dung; không
nhận path/file name từ HTTP. Mỗi source snapshot mới mở deck rỗng riêng,
không ghi đè hoặc tự migrate file của snapshot cũ. Header hiển thị bản
project/deck đang mở. Source đổi thì save/start cũ bị chặn; explicit Mở
pool nhận source mới. Project hỏng được ghi lỗi trong danh sách, không
xóa hoặc thay bằng project rỗng. Đọc/mở chưa Save không tạo file deck.

Ảnh dùng nguyên bộ verify U1b, tối đa tổng 24 MiB, không đọc URL/path từ
file nhập. Snapshot giữ byte PNG đã kiểm trong bộ nhớ; cache bị hỏng/xóa
sau đó không đổi ảnh của trận đang chơi. Open/start mới kiểm lại cache,
lỗi giữ context/trận trước. Chỉ serve hash thuộc snapshot, không duyệt
asset cache toàn cục. Quyền ảnh vẫn là khai báo người dùng.

Restart giữ project/ảnh/deck trên disk, chưa lưu trận. Mở lại phòng, chọn
pool và tạo trận mới. Server restart khiến token cũ mất hiệu lực; trang
cũ giữ draft khi request lỗi, không tự lưu/khôi phục draft qua reload.
Sao lưu cả thư mục editor hoặc bundle project kèm file deck; deck riêng
chỉ có pin, không chứa definition/ảnh. Giữ snapshot/bundle project cũ nếu
muốn dùng lại deck cũ; chưa có UI quản lý lịch sử/rebase nhiều snapshot.

## Kiểm chứng và điểm dừng

Đang chốt kiểm thử và CI/artifact đúng source; chưa nghiệm thu U1c.2.

Dừng sau mốc này. U1c.3 cần thiết kế binding template/review custom riêng,
rồi U1d audit toàn U1 và W1 Windows 11 desktop thực. Không dùng Windows
runner thay nghiệm thu Windows 11 desktop. Chưa đóng gói/bàn giao beta.
