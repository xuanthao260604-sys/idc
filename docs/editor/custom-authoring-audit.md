# U1d.2 — audit editor/lobby, writer ngoài phiên và restart

Kế thừa báo cáo `809e110`, product code `55247cf` của U1d.1. Mục này
kiểm các thao tác phối hợp còn lại của U1: editor v1, xưởng v2 và deck
lobby. Windows 11 desktop thực vẫn thuộc W1, chưa đóng gói/bàn giao beta.

## Phát hiện và sửa mất nháp v1

Khi Save v1 đã ghi file nhưng phản hồi bị mất, editor giữ lastAttempt để
Kiểm tra lưu đọc lại bản thật. Nếu người dùng sửa thêm trước khi kiểm,
code cũ adopt bản đã lưu và làm mất phần sửa mới hơn. Browser audit trước
sửa đã tái hiện đúng tên lá mới bị đổi về tên của lần Save trước.

Nay Kiểm tra lưu chỉ adopt khi nháp còn khớp lần Save ấy. Khi nháp đã đổi,
editor cập nhật baseline/revision đúng bản đã ghi, giữ nguyên nháp mới
hơn và chờ Save riêng. Token/CAS, retired IDs và clock local vẫn giữ
quy tắc cũ. Thay đổi sản phẩm chỉ nằm trong handler Kiểm tra lưu v1;
engine, luật, data/review, ảnh, store, policy/binding và path deck giữ nguyên.

## Hành trình audit mới

Chạy browser thật với ba server/app thực, thư mục Unicode tạm và hai
schema. Fixture dùng project/deck riêng; không đọc/ghi dữ liệu cá nhân
thật. Writer ngoài phiên dùng store atomic hiện có, không sửa RAM trận.

| Luồng | Điều kiện được kiểm |
| --- | --- |
| Editor v1 và xưởng v2 | Mất phản hồi Save, sửa thêm, kiểm bản thật giữ nháp mới hơn, Save tiếp dùng đúng local revision |
| Writer project | External Save đổi revision; Save cũ bị chặn, file/nháp giữ nguyên; Kiểm tra không ghi đè nháp; Tải bản lưu có Hủy/xác nhận bỏ nháp |
| Nhập project | JSON lỗi và schema chéo bị từ chối; preview/hủy và hủy bỏ nháp giữ dữ liệu; áp dụng chỉ thành nháp; Save riêng dùng clock local, bỏ revision 99 nhập vào |
| Xuất project | Download thật từ nút UI, đúng project và revision đã lưu |
| Restart editor/xưởng | Save bằng phiên cũ giữ nháp; kết nối lại, đọc bản thật và Save tiếp thành revision 6 |
| Trận normal đang chạy | Private view và catalog giữ snapshot trong khi project nguồn được sửa qua editor/import/restart |
| Lobby normal đổi pool | Hủy mở pool giữ nháp và trận; xác nhận mở snapshot mới giữ file deck snapshot cũ riêng |
| Writer deck normal/template | Save cũ bị chặn; Kiểm tra đọc bản ngoài phiên, giữ nháp; Hủy tải/compile giữ nháp, xác nhận bỏ mới nhận bản lưu |
| Nhập deck | Sai pool/profile bị chặn; cancel/preview/apply không ghi file; Save riêng mới ghi, Download chứa đúng header pool/revision/pin |
| Restart deck template | Giữ nháp qua lỗi phiên; kết nối lại project và kiểm deck rồi Save riêng thành công |
| Restart lobby normal | Save/Check giữ nháp; Tải bản lưu có Hủy; xác nhận bỏ và Mở pool khôi phục đúng deck đã lưu |

Lobby normal sau restart cần Mở pool lại. Check giữ nháp tại trang hiện
có; chưa tự gộp hoặc tự lưu nháp qua restart. Trận nằm trong RAM cần tạo
mới sau khi server dừng; không coi đó là lưu/recover trận. Mọi ghi file
ở hành trình đều có Save hoặc external writer chủ ý, không autosave.

Không thêm unit test chỉ để lặp handler; regression bug được kiểm bằng
UI/HTTP và file thật. Full platform thêm một browser step/report, đạt
144 bước/131 report; unit/HTTP vẫn là 7177 test/84 file. Bằng chứng
source cuối và artifact được chốt ở phần dưới.

## Bổ sung hồi quy quyết định cuối lượt

Run Windows đầu `49817335526` trên `3dde65a` qua unit nhưng dừng ở
journey template cũ khi End Phase có quyết định discard và timing window
vẫn open, priorityPlayer=null. Helper settle cũ chỉ xét window khác open
nên bỏ sót quyết định, rồi không tìm thấy nút sang lượt. Đây là thiếu
thao tác trong harness; game đang yêu cầu bỏ bài đúng luật.

Helper nay xét cả pending decision/priority null, chọn đúng ghế rồi bỏ
bài qua form UI trước khi chuyển phase. Giữ nguyên assertion ba mẫu ở
cả hai ghế qua ít nhất ba lượt; không sửa engine hoặc nới gate cũ.
Audit mới thêm pool fixture riêng chỉ dùng mẫu rút 2 trước tạo trận:
6 lá ban đầu, kích hoạt thành 7, quan sát discard min=1/window=open,
xử lý qua UI về 6 rồi chuyển lượt 2. Không sửa state giữa trận.

## Checklist kết thúc U1d trong phạm vi U1

| Gate U1d | Bằng chứng |
| --- | --- |
| Schema, clock, namespace, file lỗi/xung đột/reopen | Suite project v1/v2 và deck v1/v2 hiện có; audit writer/restart mới |
| Ảnh byte thật, quyền dùng, cache, bundle và frame/back | Suite asset/editor, journey editor và template đã có; hash bảo toàn toàn bộ file cũ |
| Import/export, cancel, draft, lỗi phản hồi và restart | Journey cũ và audit phối hợp mới ở trên |
| Custom capability, policy/binding và tách official | Suite template/pool/backend hiện có, portable fixture Linux → Windows, capability bytes và 130 report baseline |
| Hai app cùng host | U1d.1 HTTP và hai tab cùng context, được chạy lại trong full platform |
| Full Linux/Windows và provenance | Phải đạt mọi bước, raw log, ZIP digest/source SHA, report và hash bảo toàn trước kết luận |

Nếu các gate trên đều đạt, U1d và U1 đóng trong phạm vi quái thường,
ảnh tĩnh và ba mẫu Phép cố định đã định. W1 vẫn là bước kiểm Windows 11
desktop thực (ước lượng 1–3 ngày công khi có môi trường), rồi B1 báo cáo.
U2 thay toàn bộ nội dung bài/ảnh vẫn là mở rộng sau. Chưa đóng gói hoặc
bàn giao beta khi chưa được yêu cầu.

## Kết quả đã chốt

Source `e1ae3ab38b1297ae808164a98ff76022ad822ea9`, [CI 49819707070](https://github.com/xuanthao260604-sys/idc/actions/runs/49819707070)
Windows/Ubuntu đều completed/success, raw log hai job khớp commit.
Local Linux, Ubuntu CI và Windows đều đạt **7177 test/84 file**; 84 suite
cũ giữ nguyên số ca. Không tăng số unit test bằng ca lặp handler.
Linux/Windows đạt **144/144 bước, 131/131 browser report**,
runtimeExceptions=0. Product code `3dde65a` đã commit trước platform local; helper/fixture
cuối áp dụng trước các bước browser liên quan local và commit sau đó. CI
checkout toàn bộ source cuối ở trên.

Đã đọc metadata, kiểm ZIP digest và parse tất cả log/report Windows.
130 report baseline từ source `55247cf`, CI `49014098279` giữ facts
khi bỏ riêng browserVersion; thứ tự 143 bước cũ giữ nguyên. Report audit
mới khớp Linux/Windows khi bỏ platform/browserVersion; so chéo các report
cũ còn bỏ tên browser Chromium/Microsoft Edge, không bỏ field hành vi.
Capability log giữ nguyên byte.

| Bằng chứng Windows | Giá trị |
| --- | --- |
| Artifact | `windows-validation-49819707070-1` |
| Artifact ID | `17011904439` |
| ZIP SHA-256 | `f2ab29d8a96874d090f5a922873f3ea5dd70eb1c0c5025b6839a2be9856f3926` |
| Report trong ZIP | `2026-12-16T14-27-41-565Z-1644/report.json` |
| Runtime | win32/x64, OS 10.0.26100, Node 24.19.0, npm 11.17.0 |
| Browser | Edg/158.0.4370.61 |
| Windows 11 desktop thực | `windows11DesktopVerified=false` |

Inventory hash từ `809e110` xác nhận mọi file cũ ngoài editor v1, runner
platform, helper template browser và phần README/roadmap nối thêm giữ nguyên. Engine, protocol,
card data/review/evidence, ảnh/khung/mặt sau, store/policy/binding, mọi
unit test/fixture cũ, lockfile và workflow giữ byte. Official vẫn 112 định
nghĩa/95 quái thường/17 hiệu ứng/13 scope, nhập 95 verified/17 historical
pending; không gán trạng thái dữ liệu custom thành verified hoặc cộng
ba mẫu vào số hiệu ứng official.

**U1d.2, U1d và U1 đã đạt trong phạm vi đã định ở checklist trên.**
Các giới hạn normal-lobby restart/RAM, ảnh tĩnh và ba mẫu đóng vẫn giữ
như tài liệu. Dừng sau báo cáo, chuyển mốc kế tiếp sang W1 kiểm Windows
11 desktop thực, ước lượng 1–3 ngày công khi có môi trường, rồi B1 tổng
hợp sẵn sàng beta. Cloud/CI không thay thế kiểm trực tiếp desktop.
U2 thay toàn bộ nội dung riêng còn ở sau; chưa đóng gói/bàn giao beta.
