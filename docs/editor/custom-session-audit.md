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

Full platform thêm đúng một bước browser và một report: dự kiến 143 bước,
130 report. Kết quả và artifact cùng source sẽ được ghi sau khi CI đạt.
Không dùng kết quả của code trước thay cho kiểm source mới.

## Điểm dừng và phần tiếp theo

Chốt U1d.1 sau raw log/artifact Windows và hồi quy đầy đủ. U1d tiếp theo
cần audit phối hợp các cửa sổ editor/lobby khi project hoặc deck bị đổi
ngoài phiên, import/export lỗi/cancel và restart qua các phiên bản v1/v2;
đối chiếu các gate đã kiểm trước, chỉ bổ sung ca còn thiếu. Ước lượng còn
0,5–1 ngày công cho U1d, chưa gồm CI queue/phát hiện lỗi. Sau U1 vẫn W1
Windows 11 desktop thực (1–3 ngày khi có môi trường) và B1 báo cáo; U2
thay toàn bộ nội dung riêng là mở rộng sau. Chưa đóng gói/bàn giao beta.
