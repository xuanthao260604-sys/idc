# U1d.1 — audit phiên ghế giữa hai app custom

Kế thừa `74245b4` (U1c.3c đã chốt trên code `c7dee68`). Đây là mục đầu
của U1d, tập trung hai app cùng host khác cổng; chưa đóng toàn bộ U1d.
Windows 11 desktop thực và đóng gói/bàn giao beta vẫn chưa thực hiện.

## Phát hiện và sửa

Normal custom và template cùng đặt `ygo_custom` với Path=/ trên
127.0.0.1. Cookie được dùng chung giữa các cổng, nên chọn ghế ở app này
thay cookie của app kia. Token lạ bị server kia từ chối; state trận và
file deck vẫn còn, nhưng phải chọn lại ghế để tiếp tục.

Template nay dùng riêng `ygo_template` trong UI và API programmatic.
Normal custom giữ `ygo_custom`, beta mặc định giữ `ygo_beta`. Cookie vẫn
HttpOnly, SameSite=Strict, Path=/; lựa chọn ghế là hotseat local có chủ ý,
không phải tài khoản/đăng nhập. Không đọc token từ project, không di chuyển
hoặc xóa dữ liệu cũ. Phiên template cũ cần chọn ghế lại khi mở server mới;
trận trong RAM không được tuyên bố lưu qua restart.

Thay đổi sản phẩm chỉ là tên cookie template và union tham số trusted
của server dùng chung. Không đổi engine/Chain, policy/binding, dữ liệu bài,
ảnh/khung/mặt sau, store hoặc đường dẫn project/deck. Assertion cookie
của HTTP test template cũ cập nhật sang tên mới, vẫn giữ nguyên 9 ca.

## Kiểm chứng

Bốn integration test mới dùng hai server thực và cookie jar theo host:

| Ca | Điều kiện |
| --- | --- |
| Chọn/đổi ghế A/B | Mỗi app giữ ghế và private view của mình, file không đổi |
| Cookie lạ/đổi tên/giả | 401; ghế khác 409; trạng thái trận không đổi |
| Lệnh mang duelId app kia | Từ chối với cookie đúng app nhận; cả hai trận không đổi |
| Restart template | Cookie cũ bị từ chối, normal giữ nguyên; chọn ghế mới vào trận RAM mới, project/deck/sentinel giữ nguyên |

Browser riêng dùng hai tab cùng browser context, hai cổng, hai app thật
và input CDP qua UI chọn ghế/đầu hàng. Kiểm cookie thực của browser,
đổi ghế hai chiều, restart template, chọn lại ghế và concede; đối chiếu
private view normal trước/sau và snapshot sáu file tạm. Fixture chỉ được
tạo trước mở app; không sửa state trận. HTTP fixture dùng Connection: close để không tái dùng socket Undici cũ
qua hard restart; browser vẫn dùng kết nối/cookie thực. Mọi dữ liệu kiểm nằm trong thư
mục tạm Unicode, không dùng project/deck cá nhân thật.

Full platform thêm đúng một bước browser và một report. Bằng chứng
đã đạt và giới hạn được ghi bên dưới.

## Điểm dừng và phần tiếp theo

Chốt U1d.1 sau raw log/artifact Windows và hồi quy đầy đủ. U1d tiếp theo
cần audit phối hợp các cửa sổ editor/lobby khi project hoặc deck bị đổi
ngoài phiên, import/export lỗi/cancel và restart qua các phiên bản v1/v2;
đối chiếu các gate đã kiểm trước, chỉ bổ sung ca còn thiếu. Ước lượng còn
0,5–1 ngày công cho U1d, chưa gồm CI queue/phát hiện lỗi. Sau U1 vẫn W1
Windows 11 desktop thực (1–3 ngày khi có môi trường) và B1 báo cáo; U2
thay toàn bộ nội dung riêng là mở rộng sau. Chưa đóng gói/bàn giao beta.

## Chốt U1d.1 — 12/12/2026

Run đầu `49013433638` trên `ed28238` dừng ở ca HTTP restart mới với
ECONNRESET do socket keep-alive của fixture. Commit cuối dùng kết nối
HTTP fixture mới qua hard restart, giữ browser dùng kết nối thực và
giữ nguyên các assertion về cookie/state/file. Bốn ca mới đã chạy lại.
Local platform khởi chạy trước commit fixture cuối; product code không
đổi giữa hai commit, bước build/browser dùng fixture cuối. CI bên dưới
checkout toàn bộ source cuối.

Source `55247cfc33ae7a3441d7e3ebe014382f57e9f13c`, [CI 49014098279](https://github.com/xuanthao260604-sys/idc/actions/runs/49014098279)
Windows/Ubuntu đều success trên cùng commit. Đã kiểm raw log hai job,
metadata, digest ZIP và tất cả step log/browser report trong artifact.
Local Linux/Ubuntu CI/Windows đạt **7177 test/84 file**, thêm 4 ca mới;
83 suite cũ giữ số ca. Linux/Windows đạt **143/143 bước, 130/130 browser
report**, runtimeExceptions=0. New report session isolation khớp giữa
hai nền tảng khi bỏ platform/browserVersion. Các report cũ so chéo hệ
điều hành bỏ thêm tên browser Chromium/Microsoft Edge.

| Bằng chứng Windows | Giá trị |
| --- | --- |
| Artifact | `windows-validation-49014098279-1` |
| Artifact ID | `16634527866` |
| ZIP SHA-256 | `7f3ef67acf6beeb215ec2aaa6ded050dcdcd22cf86053cebd9cd68b047b92d04` |
| Report trong ZIP | `2026-12-12T19-07-17-693Z-1428/report.json` |
| Runtime | win32/x64, OS 10.0.26100, Node 24.19.0, npm 11.17.0 |
| Browser | Edg/158.0.4370.61 |
| Windows 11 desktop thực | `windows11DesktopVerified=false` |

Baseline source `c7dee68`, CI `49008067191`: đủ **129 browser report cũ
giữ facts** khi bỏ riêng browserVersion; capability log giống nguyên
byte. Thứ tự 142 bước cũ giữ nguyên. Toàn bộ dữ liệu/review/evidence,
engine/Chain, store/policy/binding, ảnh/khung/mặt sau, fixture cũ, lockfile
và workflow giữ hash. Chỉ assertion tên cookie trong test backend cũ
đổi theo hành vi mới; không sửa golden hoặc nới điều kiện lỗi. Capability
official vẫn 112 định nghĩa/95 quái thường/17 hiệu ứng/13 scope; trạng
thái nhập 95 verified/17 historical pending, tách khỏi runtime custom.

**U1d.1 đạt; U1d tổng thể còn mở.** Dừng sau báo cáo này. Tiếp theo audit
phối hợp editor/lobby với writer ngoài phiên và import/restart v1/v2,
còn khoảng 0,5–1 ngày công; W1 Windows 11 desktop thực và B1 vẫn ở sau.
Chưa đóng gói hoặc bàn giao beta.
