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

**U1c.2 đạt trong phạm vi phòng chuẩn bị và bàn đấu quái thường custom
opt-in nêu trên. U1 tổng thể và template U1c.3 chưa hoàn tất.**
Code `94b1f9a8ff8b539d55d8a4b7cb25f056783c15e8` tại [CI 48971840005](https://github.com/xuanthao260604-sys/idc/actions/runs/48971840005), attempt 1.
Ubuntu job `150624191155`, Windows job `150624191423` completed/success;
đã đọc checkout SHA đúng source ở cả hai job. Local/Ubuntu/Windows đạt
**7088/7088 test trong 80 file**, gồm 11 ca mới
`tools/custom-play-server.test.ts`; 79 suite cũ giữ nguyên số ca.
Typecheck, data/build, vanilla/mixed smoke đạt. 33 ca beta server cũ giữ
nguyên; không sửa assertion hoặc golden để cho code mới qua.

11 ca HTTP mới kiểm read-only startup, explicit open/save/start, normal
catalog/ảnh byte thật, no autosave, pinned import/preview/export, copy
limit và stale/concurrent versions, project thay nội dung nhưng giữ
revision, source snapshot mới không đè deck cũ, ảnh thiếu/hỏng giữ game,
external deck writer/check/missing file, restart, token/Origin/content/
body/strict schema/UUID guards, corrupt deck/project và cookie custom.
Deck sentinel A/B cạnh bên giữ nguyên, test không mở thư mục dữ liệu
người dùng thật. Open/start lỗi không đổi game đã chạy hoặc sửa file lỗi.

Một journey mới `tools/custom-play-browser.mjs` chạy CLI thật hai lần ở
cwd/root Unicode, 1440/390 px; DOM/HTTP và chuột CDP, native confirm,
file input và download thật. Kiểm bootstrap fail/retry, mở pool/quantity,
chọn deck có chủ ý, số sai khóa Save, no autosave, save mất response rồi
check, xuất file pin, nhập JSON lỗi/cancel/áp draft, external writer qua
filesystem, save conflict giữ draft, hủy bỏ draft, reload bản lưu; rồi
Tạo trận, chọn A/B, ảnh PNG trên tay thật, A Summon/B Set qua lượt 1–3,
bài úp đối thủ không lộ definition/ảnh, A battle phá quái B và concede.
Game bắt đầu createDuel board trống, LP 8000; shuffle thật, fixture chỉ là
định nghĩa quái/ảnh tự tạo, không sửa state/board giữa hành trình. Không
coi đây là ma trận mọi parity/tribute hoặc audit U1d đã hoàn thành.
Restart CLI rồi mở lại đúng revision deck/ảnh từ disk; file deck và A/B
sentinel nguyên byte. Hai viewport nằm trong một report, không đếm đôi.
Ảnh swatch trong test/screenshot là fixture riêng, không phải artwork
người dùng hoặc dữ liệu official bịa. Không tuyên bố test keyboard mới;
input quantity dùng DOM input event, nút dùng chuột, beta keyboard cũ vẫn
ở bộ regression riêng. Cookie mode mới tách ygo_custom/ygo_beta.

Artifact `windows-validation-48971840005-1`, ID `16616179825`;
ZIP SHA-256 khớp metadata GitHub:
`809cd0bd58f5207611c725cc3ab09044eae48b85482d5179372d9bdf118d93f2`.
Report `2026-12-12T12-02-41-066Z-1640/report.json`.
Windows win32/x64, OS 10.0.26100, Node 24.19.0,
npm 11.17.0, Edg/158.0.4370.61: **140/140 bước, 128/128 browser report**,
runtimeExceptions=0. Đã đọc đủ 140 raw step log, đối chiếu JSON browser
với report/expected count/platform/version/exception. Baseline U1c.1
code `8336188`, artifact `windows-validation-48939377841-1` lưu từ chu kỳ
trước, ZIP/hash khớp metadata đã lưu: giữ đủ 138 step ID cũ theo thứ tự
khi bỏ hai step mới, 127 bộ browser facts cũ giữ nguyên khi bỏ riêng
browserVersion, capabilities.log nguyên byte. Một report custom-play
Windows khớp Linux khi bỏ platform/browserVersion, mọi flag/hai viewport/
revision cuối 3 đều khớp. Thêm syntax lobby và một browser journey,
không bỏ mode cũ hoặc tăng timeout workflow 30 phút.

Local Linux chạy full unit/HTTP, typecheck/data/build/smoke và journey
custom mới, không chạy lại bộ 140 bước tổng hợp Linux. Không lấy số
Windows điền thay Linux hoặc dùng report cũ làm bằng chứng UI custom.
Windows CI không thay Windows 11 desktop thực.

Hash so `3f3050b` xác nhận engine/protocol, runtime catalog, authoring/
asset/pool/deck store U1a/U1b/U1c.1, data/review/evidence, hình/frame/back,
deck nguồn, tests/golden cũ và package-lock/workflow nguyên byte.
Shared app chỉ thêm nhánh ảnh URL hash/nhãn custom/ẩn nút deck; CSS thêm
class ảnh riêng. Beta server chỉ thêm lựa chọn cookie, mặc định vẫn
`ygo_beta`. Package chỉ thêm script custom, không thêm/nâng dependency.
Validation thêm hai step; README/roadmap nối thêm. Capability official
vẫn 112 định nghĩa/95 quái thường/17 hiệu ứng/13 scope, không cộng quái
fixture thành dữ liệu/hiệu ứng official. Commit chốt sau CI chỉ tài liệu
[skip ci]; evidence code thuộc `94b1f9a`.

Phiên có gián đoạn môi trường; đã kiểm git status/file/process rồi tiếp
tục đúng U1c.2. Lúc kiểm đã sửa literal MIME TypeScript và driver chọn
lại cùng file/reload synchronization; không sửa engine để làm hành trình
qua. Browser cuối hoàn tất report sạch sau các sửa đó.
Dừng sau U1c.2; U1c.3 cần thiết kế binding template/review riêng trước
mở mẫu hiệu ứng, rồi U1d audit. W1 Windows 11 desktop còn mở,
windows11DesktopVerified=false. Chưa đóng gói hoặc bàn giao beta.

Dừng sau mốc này. U1c.3 cần thiết kế binding template/review custom riêng,
rồi U1d audit toàn U1 và W1 Windows 11 desktop thực. Không dùng Windows
runner thay nghiệm thu Windows 11 desktop. Chưa đóng gói/bàn giao beta.
