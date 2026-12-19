# Lộ trình Chain, bộ tạo bài riêng và Windows 11

Ngày lập: 09/11/2026. Trạng thái: đề xuất phạm vi và ước lượng, chưa phải
review luật hoặc bằng chứng đã triển khai. Hoàn thành từng mốc rồi dừng báo
cáo; không tự mở rộng sang mốc khác khi hướng thực hiện chưa rõ.

Trạng thái ngày 25/11/2026: [C4e nghiệm thu](chain-beta-closure.md) đã đóng
Chain C1–C4 trong scope hữu hạn. Mục kế tiếp U1; W1 desktop Windows 11
vẫn chưa kiểm chứng, chưa đóng gói/bàn giao beta. Các mốc bên dưới giữ
bối cảnh và ước lượng tại thời điểm lập/cập nhật.

## Điểm xuất phát đã xác nhận

Nhánh work ở `11b7272`, cha trực tiếp là `ae2d567`. Commit chốt chỉ sửa
bốn file tài liệu. CI `42198431280` chạy source `ae2d567`, Windows/Ubuntu
thành công: 3603 test/60 file; artifact Windows đạt 112 bước/102 browser
report, không runtime exception. Chi tiết và giới hạn nguồn Linux tại
[audit Trap Hole bốn liên kết](trap-four-interaction-audit.md).
Không chạy lại audit đã hoàn thành chỉ để khởi động lộ trình này.

Runtime có 112 định nghĩa, 95 quái thường và 17 lá hiệu ứng trong 13 scope.
Đây không phải 112 hiệu ứng đã triển khai. Dữ liệu nhập 95 verified và
17 historical pending giữ độc lập với review/runtime/test. Chain hiện hỗ
trợ các pattern được pin tới bốn liên kết; chưa có Chain tổng quát.
Windows CI không thay thế Windows 11 desktop thực tế.

C1 đã hoàn tất phần thiết kế tại [ma trận Chain beta](chain-beta-scope.md):
giữ pool hiện có, tổng quát hóa S → Magic Jammer → Seven và prefix Trap Hole
→ Seven trong giới hạn copy/zone; gồm trường hợp nhiều Trap Hole trước Seven.
Bound suy từ các họ này là tối đa tám link, không phải giới hạn luật chung.
Các tổ hợp mới chưa mở; v5 vẫn active, phải qua candidate/review trước C3.

## Mốc cần hoàn thành

Thời gian dưới đây là ngày công tập trung, khoảng 6–8 giờ/ngày, gồm sửa lỗi,
kiểm thử và báo cáo từng mốc. Không phải thời gian chạy CI hoặc cam kết lịch.

| Mốc | Nội dung và đầu ra | Điều kiện hoàn thành | Ước lượng |
| --- | --- | --- | --- |
| C1 — Chốt phạm vi Chain beta | Ma trận cửa sổ, speed, root/response, số bản sao hợp lệ và pattern cho pool được chọn; phân biệt phần hiện có/phải bổ sung/ngoài beta. Đánh giá giới hạn bốn link và cách tiến tới dispatcher dùng chung. | Có danh sách pattern và ca từ chối cụ thể, căn cứ luật đủ cho phần mới, tiêu chí nghiệm thu được chốt trước thay engine. | 1–2 ngày |
| C2 — Nền tảng xử lý dùng chung | Thiết kế và triển khai từng phần dispatcher/resume/cleanup thay sự phụ thuộc vào từng độ dài Chain, giữ adapter và review gate. Duy trì các pattern cũ trong lúc chuyển đổi. | Test LIFO, hai Pass/priority, cost không hoàn, activation/effect negation tách biệt, source/link identity, pause/resume một lần và terminal/concede đạt; không bật capability chưa review. | 3–5 ngày |
| C3 — Nối phạm vi beta | Mở đúng các tổ hợp đã chốt ở C1 bằng hành động thật; discovery, preview, quyết định riêng tư và public facts cùng phản ánh khả năng server. | Ma trận A/B, cùng/khác chủ, LP biên, Main1/Main2, tay/Set, stale/retry/handle và cleanup đạt; kiểm chuỗi dài hơn bốn chỉ khi C1 duyệt và fixture tuân thủ giới hạn bản sao. | 2–4 ngày |
| C4 — Audit và đóng Chain beta | Hành trình nhiều lượt qua các pattern C1, hồi quy pool cũ, lỗi nhập bảo toàn dữ liệu/deck, toàn bộ bộ kiểm chứng Linux và Windows CI. | Đạt checklist đóng Chain bên dưới; report/log khớp cùng source SHA, ghi rõ phần chưa hỗ trợ. | 2–3 ngày |
| U1 — Bộ tạo bài riêng giới hạn | Namespace custom, revision, nhập/sửa/lưu/xuất tên, ảnh và thuộc tính; chỉ chọn mẫu hiệu ứng đã có handler/review. Kiểm tra file lỗi và dùng deck custom riêng. | Lưu/mở lại đúng; lỗi không phá dữ liệu/deck cũ; không eval văn bản hoặc mã tải lên; bài custom không tự xuất hiện trong pool chính thức. | 4–7 ngày |
| W1 — Kiểm chứng Windows 11 | Chạy đúng source trên Windows 11 desktop: khởi động, đường dẫn Unicode/khoảng trắng, Edge/Chrome, seat/privacy, deck/custom save/restart và các hành trình Chain đại diện. | Có report tự động và checklist thao tác thực tế, OS/browser/source rõ; sửa xong lỗi chặn. Cần môi trường Windows 11 thực. | 1–3 ngày khi có môi trường |
| B1 — Chốt khả năng bàn giao beta | Tổng hợp phạm vi, hạn chế, hướng dẫn chạy/sao lưu và danh sách lỗi còn lại. | C4, U1, W1 đạt nếu bộ tạo bài riêng nằm trong beta đích; người dùng yêu cầu đóng gói/bàn giao thì mới thực hiện phần đó. | 1–2 ngày, chưa gồm đóng gói |

Thứ tự đề xuất: C1 → C2 → C3 → C4 → U1 → W1 → B1. Kiểm thử Windows CI
duy trì trong các mốc code, không đợi W1 mới xét tương thích Windows.
Mốc C1 phải quyết định phần nào thực sự cần tổng quát hóa; ước lượng C2/C3
sẽ cập nhật sau khi thiết kế được chốt. Không mặc định thêm Quick-Play hoặc
lá mới để chứng minh Chain: mọi lá/pattern mới cần review riêng.

## Điều kiện kết thúc phần Chain

“Đóng Chain beta” là đạt trọn phạm vi C1 đã chốt, không phải hoàn thành mọi
luật Chain của Yu-Gi-Oh!. Chỉ đóng C4 khi đồng thời đạt:

1. Có ma trận capability có phiên bản; mọi pattern được công bố đều có
   activation/resolution thực, còn pattern ngoài scope bị từ chối trước
   mutation. Không dùng số lượng test hoặc một chuỗi rất dài làm tiêu chí duy nhất.
2. Timing/priority/speed, LIFO, phí, nguồn/target, negate và cleanup đúng
   căn cứ được review cho từng pattern; không mở response giữa resolution.
3. Quyết định pause/resume, retry/stale, link/handle cũ, kết thúc trận và
   tạo trận mới không làm trả phí/xử lý hai lần hoặc giữ context cũ.
4. UI và PlayerView thống nhất với server; không lộ tay/deck/bài úp hoặc
   journal nội bộ; hủy preview không thay state.
5. Có test engine, adapter/HTTP và UI thật, gồm hành trình nhiều lượt;
   test fixture ban đầu được ghi riêng với trận tự nhiên.
6. Toàn bộ kiểm chứng bắt buộc trên Linux và Windows CI đạt cùng source
   cuối; đọc artifact, đối chiếu raw log/report và giải thích mọi khác biệt
   với baseline. Số test/bước/report cập nhật theo thực tế, không hứa giữ số cũ.
7. Không còn lỗi đã biết chặn phạm vi C1; dữ liệu/review cũ, khung/mặt sau
   và deck lưu được bảo toàn. Các giới hạn còn lại được ghi rõ trong báo cáo.

SEGOC tổng quát, Trigger mới giữa/sau Chain, Damage Step nâng cao,
modifier/replacement, Continuous/Quick-Play, summon-negation và các nhóm
hiệu ứng ngoài pool không tự thuộc phạm vi beta này. C1 phải liệt kê chính
xác ngoại lệ nào cần có. Nếu yêu cầu beta đổi thành tương thích đầy đủ Goat,
phải mở lại phạm vi/ước lượng; không coi C4 là đã đạt mục tiêu đó.

## Beta và mục tiêu sau Chain

C4 là điểm kết thúc phần Chain để chuyển sang bộ tạo bài riêng. Nó chưa
cho phép đóng gói hay bàn giao beta. Lộ trình đề xuất giữ bộ tạo bài riêng
giới hạn trong beta đích; đây là lựa chọn phạm vi cần chốt ở C1, không phải
khẳng định editor hiện đã có hoặc mọi hiệu ứng tự tạo đều chạy được.

U1 dùng mẫu hiệu ứng đã hỗ trợ. Thêm cơ chế hiệu ứng mới là công việc riêng,
cần handler/review/test mới và không nằm trong ước lượng editor ban đầu.
Thay toàn bộ bài và hình ảnh bằng nội dung riêng là giai đoạn U2 sau đó:
ước lượng kỹ thuật sơ bộ 2–5 ngày nếu đã có đủ dữ liệu/ảnh hợp lệ và chỉ
dùng mẫu đã hỗ trợ; thời gian sáng tác, cung cấp nội dung và viết hiệu ứng
mới chưa thể ước lượng khi chưa biết số lượng. Không xóa catalog cũ để thay
nội dung; chuẩn bị bộ nội dung riêng có revision và chuyển đổi có kiểm tra.
Khung/mặt sau người dùng cung cấp được giữ, chỉ thay theo yêu cầu rõ ràng.

Windows 11 là nền tảng cuối xuyên suốt. W1 là gate bắt buộc trước bàn giao;
nếu chưa có môi trường thì ghi bị chặn, không dùng Windows runner để đánh
dấu desktop đã kiểm chứng. Không yêu cầu người dùng nhận beta để bù việc
chưa kiểm chứng của môi trường phát triển. Online/auth/lưu trận, AI,
Fusion/Ritual hoặc toàn bộ luật Goat không tự được thêm vào beta hotseat này.

## Tổng thời gian và điểm cập nhật

- Đóng phần Chain C1–C4: **8–14 ngày công** (khoảng 2–3 tuần làm việc).
- Chain → editor giới hạn → Windows 11 → báo cáo sẵn sàng beta:
  **14–26 ngày công** tổng cộng (khoảng 3–6 tuần làm việc).
- Dự phòng 25–35% cho thiết kế lại/lỗi liên nền tảng: nên lập lịch tổng
  **18–35 ngày công**, khoảng 4–7 tuần làm việc.

Các khoảng trên chưa gồm chờ nguồn luật, CI queue, quyền/máy Windows 11,
phản hồi phạm vi, sáng tác nội dung U2 hoặc đóng gói/phân phối. Không gán
ngày phát hành khi các phụ thuộc chưa sẵn sàng. C1 cần rà soát lại khoảng
ước lượng theo code thực; C4/U1/W1 đều có điểm dừng báo cáo riêng. Nếu
thay scope hoặc xuất hiện lỗi nền tảng, báo tác động trước khi đổi hướng.

C2a đã thêm [validator graph và ledger ứng viên](bounded-counter-candidate.md)
theo ma trận. [C2b](bounded-counter-dispatcher.md) đã thêm oracle LIFO và
dispatcher/journal ứng viên, chưa nối gameplay hoặc bật activation mới.
Đã thêm [C2c kernel LIFO dùng chung](reviewed-lifo-integration.md) cho các
pattern đang mở, vẫn giữ gate/frame/behavior v5. [C3a review phạm vi mới](../rules/bounded-counter-review.md) đã chốt thiết kế
inactive ngày 10/11/2026. Mục tiếp theo là C3b: gate/frame/activation,
discovery và UI theo sáu nhóm kiểm tra; chưa có live v6 hoặc test hiệu ứng
scope mới. C3/C4 chưa hoàn tất.
Ước lượng C2–C4 ở mốc C1
là 7–12 ngày công, cần cập nhật tiếp theo kết quả tích hợp. Chu kỳ làm việc
lấy 30 phút làm mốc dừng; nếu đang dở tác vụ
tại mốc đó thì hoàn thành tác vụ ấy rồi dừng báo cáo, không mở mục mới.

Cập nhật 12/11/2026: [C3b.1](bounded-counter-review-gate.md) chuẩn bị
schema/preflight v6 và guard registry chưa triển khai. Chưa bật v6; bước
tiếp theo C3b.2 nối live context/resolver, rồi activation/discovery/UI và
kiểm chứng trước khi mở gate. Ước lượng C3 tổng thể vẫn 2–4 ngày công.

Cập nhật 23/11/2026: [C3b.2a](counter-resolution-entry.md) nối checkpoint
đầu vào vào resolver v5, giữ baseline state/events và gate hiện tại. Bước
tiếp theo C3b.2b làm frame/resolver hữu hạn; C3/C4 chưa hoàn tất, chưa mở
v6 hoặc đóng gói beta. Sau Chain vẫn là bộ tạo bài riêng và Windows 11.

Cập nhật tiếp 23/11/2026: [C3b.2b.1](bounded-counter-frame.md) thêm hợp
đồng frame staged; chưa nối resolver/live state. Mục tiếp theo C3b.2b.2
là parent resolver/event thật/resume/cleanup/terminal, rồi mới activation
và UI scope mới. C3/C4 chưa hoàn tất; editor và Windows 11 giữ mục tiêu sau.

Cập nhật 24/11/2026: [C3b.2b.2](staged-bounded-parent.md) nối parent staged
với handler/event thật và frame lifecycle. Bước tiếp theo C3b.3 là server
state/gate/activation/discovery/preview/projection/UI; chưa mở v6 hoặc đóng
C3/C4. Sau Chain vẫn là bộ tạo bài riêng và Windows 11 desktop thực.

Cập nhật tiếp 24/11/2026: [C3b.3a](bounded-live-backend.md) nối backend
v6 bằng cấu hình server explicit opt-in, không đổi default manifest/review
v5. Tiếp theo C3b.3b kiểm HTTP/UI/browser và active review trước khi bật
mặc định; C4 audit nhiều lượt còn giữ nguyên. Chưa đóng C3/Chain/beta;
U1 bộ tạo bài riêng và W1 Windows 11 desktop thực vẫn ở sau Chain.

Cập nhật tiếp 24/11/2026: [C3b.3b.1](bounded-live-http-ui.md) kiểm đường
HTTP/UI/browser với registry v6 explicit opt-in; chưa đổi active review
hoặc manifest mặc định. C3b.3b.2 còn ma trận HTTP/UI và gate review/default,
rồi C4 audit nhiều lượt. U1 và Windows 11 desktop thực giữ thứ tự sau Chain.

Cập nhật tiếp 24/11/2026: [C3b.3b.2a](bounded-boundary-http-ui.md) bổ sung
biên LP/tay-Set/phase/terminal và 11 root qua HTTP/UI explicit v6. Review/
manifest vẫn v5. Tiếp theo chốt gate review/default với baseline legacy
có phiên bản và ma trận phần còn thiếu, rồi C4 audit nhiều lượt. U1 và
Windows 11 desktop thực vẫn theo sau Chain.

Cập nhật tiếp 24/11/2026: [C3b.3b.2b](default-bounded-counter.md) chuyển
review/default sang v6, giữ loader/manifest/capability legacy v5 rõ phiên
bản và golden cũ. C4 audit nhiều lượt trên default v6 là bước tiếp theo;
chưa đóng Chain/beta. Ước lượng C4 2–3 ngày công cần cập nhật theo lỗi tìm
được; sau C4 vẫn là U1 và Windows 11 desktop thực.

Cập nhật tiếp 24/11/2026: [C4a](default-chain-multiturn-audit.md) audit
một hành trình default v6 qua lượt 3–5 sau fixture ban đầu, với Chain tám
link rồi các Chain mới. C4 chưa hoàn tất; còn các nhánh/ma trận và trận
new-game tự nhiên, reset/terminal/bảo toàn dữ liệu ở source cuối. U1 và
Windows 11 desktop thực vẫn sau khi đóng Chain.

Cập nhật tiếp 24/11/2026: [C4b](natural-newgame-chain-audit.md) audit từ
createDuel nguyên vẹn bằng input deck/seed tái lập, Set/rút qua lượt thật,
concede trong cleanup và reset giữ deck/file. C4 còn họ Phép/Counter ở
new-game và các nhánh/checklist cuối; chưa đóng Chain. U1 và Windows 11
thực vẫn sau khi đóng Chain, chưa bàn giao beta.

Cập nhật tiếp 24/11/2026: [C4c](natural-spell-chain-audit.md) thêm audit
new-game riêng Pot/Magic/Seven, hai parity và Faith dùng lại cùng Pot.
C4 còn root lựa chọn/chi phí riêng, terminal/rejection và checklist cuối;
không đồng nhất kiểm thành phần C3 với audit new-game đã chạy. Sau đóng
Chain giữ U1 bộ tạo bài riêng và Windows 11 desktop thực, chưa bàn giao beta.

Cập nhật tiếp 24/11/2026: [C4d](natural-choice-cost-audit.md) audit new-game
Fissure choice/Tribute cost-target qua lượt 1–9, Faith dùng lại root và
Chain [7,3]. C4e tiếp theo đối chiếu đúng bảy điều kiện đóng Chain ở trên,
gắn evidence hiện có và gap cụ thể, rồi kiểm đầy đủ Linux/Windows cùng
source chốt; sửa gap chặn nếu có. Không tự mở rộng luật hoặc đòi mọi root
có journey new-game giống nhau. U1 và W1 giữ thứ tự sau khi đóng Chain;
chưa đóng gói/bàn giao beta.

Cập nhật 25/11/2026: C4e đã đối chiếu đủ bảy điều kiện và full Linux/Windows
cùng code `3650a2d`: 6964 test/76 file, 136 bước/126 browser report mỗi
nền tảng; raw log/report/126 bộ facts khớp, dữ liệu/review/assets/deck giữ
nguyên. Đóng Chain C1–C4 trong phạm vi C1; chuyển mục tiếp theo sang U1
bộ tạo bài riêng giới hạn, 4–7 ngày công chia mốc nhỏ, rồi W1 Windows 11
desktop thực 1–3 ngày công khi có môi trường. Không mở U1 trong chu kỳ
C4e, không đóng gói hoặc bàn giao beta.

Cập nhật 26/11/2026: bắt đầu [U1a nền tảng project](../editor/custom-card-project.md)
sau khi Chain đã nghiệm thu. U1 chia U1a schema/store, U1b UI quái thường/
ảnh, U1c pool/deck riêng/template capability và U1d audit. Tổng 4–7 ngày
công; U1a chưa bật custom gameplay hoặc ảnh byte. Mỗi mốc dừng riêng;
không sửa catalog official/review v6 để gán quyền custom. Sau U1 vẫn W1
Windows 11 desktop thực; chưa đóng gói/bàn giao beta.

Cập nhật 12/12/2026: [U1b editor/ảnh](../editor/custom-card-editor.md) thêm
ứng dụng loopback riêng cho quái thường, ảnh decode thực và bundle có byte
PNG; dùng nguyên store U1a và frame/back. Chốt U1b rồi dừng, tiếp theo
U1c pool/deck riêng/template review và U1d audit. Không tự đưa bài draft
vào game hoặc đổi capability Chain official; sau U1 vẫn W1 Windows 11
thực, chưa đóng gói/bàn giao beta.

U1b đã nghiệm thu trên code `d56c7ab`, CI `48933785768`: Ubuntu/Windows
7032 test/78 file; Windows 138 bước/127 browser report, 126 bộ facts cũ
giữ nguyên và editor mới khớp Linux. Chi tiết source/artifact và giới hạn
ở [báo cáo U1b](../editor/custom-card-editor.md). Dừng sau mốc này;
U1c/U1d và W1 vẫn còn mở.

Cập nhật tiếp 12/12/2026: U1c chia [U1c.1 pool/deck normal-only có pin](../editor/custom-normal-pool.md)
(0,5 ngày công), U1c.2 nối UI/deck/trận custom opt-in (0,5–1 ngày),
U1c.3 template/review/capability riêng (0,5–1 ngày, cần chốt thiết kế).
Chu kỳ hiện tại chỉ U1c.1 rồi dừng; không gọi kiểm engine/adapter là
đã kiểm browser custom gameplay. Tổng U1c vẫn dự kiến 1,5–2,5 ngày công;
U1d audit và W1 Windows 11 desktop thực giữ phía sau, chưa bàn giao beta.

U1c.1 đã nghiệm thu trên code `8336188`, CI `48939377841`: Linux/Windows **7077 test/79 file**, Windows **138 bước/127 browser report**, 127 bộ facts/capability cũ giữ nguyên. Dừng sau thư viện normal-only; U1c.2 UI/trận opt-in, U1c.3 template/review, U1d và W1 còn mở. Bằng chứng và giới hạn tại [báo cáo U1c.1](../editor/custom-normal-pool.md).

Cập nhật U1c.2: [phòng custom và trận quái thường](../editor/custom-play.md)
nối snapshot/project, deck có pin và ảnh đã verify vào UI hotseat riêng.
Chu kỳ này chốt U1c.2 rồi dừng, chưa mở U1c.3. Bước tiếp theo cần thiết kế
binding template/review riêng (ước lượng 0,5–1 ngày công, cập nhật theo
thiết kế), rồi U1d audit 1 ngày và W1 Windows 11 desktop thực 1–3 ngày
khi có môi trường. Không đóng gói/bàn giao beta.

U1c.2 đã nghiệm thu trên code `94b1f9a`, CI `48971840005`: **7088 test/80 file**, Windows **140 bước/128 browser report**, 127 facts/capability cũ giữ nguyên và journey custom mới khớp Linux. Dừng sau phòng/deck/trận quái thường; U1c.3 thiết kế binding template/review là bước kế tiếp, rồi U1d và W1. [Báo cáo U1c.2](../editor/custom-play.md) ghi source/artifact và giới hạn; chưa đóng gói/bàn giao beta.

Cập nhật U1c.3a: đã chốt [thiết kế ba mẫu Normal Spell custom](../editor/custom-template-design.md)
rút 2/gây 800/hồi 1000, schema v2/fork không sửa v1 và policy/binding theo
definition/revision/hash thật. Mốc này chỉ tài liệu, không bật template
hoặc tính bằng chứng U1c.2 như test hiệu ứng custom. Dừng sau 3a.
3b backend/gate 0,5–1 ngày và 3c UI/kiểm chứng 0,5–1 ngày: còn 1–2 ngày
công, cập nhật từ ước lượng toàn 3 cũ 0,5–1 ngày do thêm tích hợp schema/
fork và pin policy. Không thêm handler/luật mới. U1d audit 1 ngày, W1
Windows 11 desktop thực 1–3 ngày khi có môi trường và B1 giữ thứ tự sau;
chưa đóng gói/bàn giao beta.

Cập nhật U1c.3b: [backend project/template v2](../editor/custom-template-backend.md)
thêm store/fork giữ v1, catalogue/gate/compiler/binding và deck/API riêng.
Chỉ backend programmatic, chưa đưa ba mẫu vào UI hiện tại. Chốt 3b rồi
dừng; 3c UI/editor/preview/game và browser còn khoảng 0,5–1 ngày công,
rồi U1d audit và W1 Windows 11 desktop thực. Chưa đóng gói/bàn giao beta.

U1c.3b đã nghiệm thu trên code `488abb1`, CI `48987032569`: **7168 test/82 file**, thêm 80 ca backend/engine, Windows giữ **140 bước/128 browser report** và 128 facts/capability cũ. Schema/fork/policy/binding/deck/API v2 đạt; chưa nối UI. Dừng sau 3b; tiếp theo 3c UI/kiểm chứng khoảng 0,5–1 ngày công, rồi U1d và W1. [Báo cáo U1c.3b](../editor/custom-template-backend.md) ghi source/artifact và giới hạn; chưa đóng gói/bàn giao beta.

## Mốc U1c.3c đã chốt — 12/12/2026

[Xưởng ba mẫu Phép](../editor/custom-template-workshop.md) hoàn tất trên
source `c7dee68`, [Windows/Ubuntu CI 49008067191](https://github.com/xuanthao260604-sys/idc/actions/runs/49008067191)
7173 test/83 file; Linux/Windows 142 bước/129 browser report,
runtimeExceptions=0. Editor/fork v2, ba mẫu đóng, ảnh thật, import/export,
nháp/lost-save, pin deck và gameplay hai ghế qua ít nhất ba lượt đã kiểm.
128 report cũ/capability và dữ liệu/review/khung/mặt sau/deck được giữ.
U1c.3 đóng trong scope này, không mở Chain mới hoặc hiệu ứng tùy ý.

Dừng sau báo cáo. Còn U1d audit toàn U1 khoảng 1 ngày công; W1 Windows
11 desktop thực 1–3 ngày khi có môi trường, rồi B1 báo cáo. Đây là ước
lượng công sức, chưa gồm CI queue/phát hiện lỗi. U2 thay toàn bộ bài/hình
bằng nội dung riêng là phần mở rộng sau; giữ catalog cũ. Chưa đóng gói
hoặc bàn giao beta khi chưa được yêu cầu.

## U1d.1 — phiên ghế cùng host, 12/12/2026

[Báo cáo U1d.1](../editor/custom-session-audit.md): source `55247cf`,
[CI 49014098279](https://github.com/xuanthao260604-sys/idc/actions/runs/49014098279)
Windows/Ubuntu 7177 test/84 file; Linux/Windows 143 bước/130 browser
report, runtimeExceptions=0. Tách cookie template, kiểm hai tab cùng
browser, đổi ghế và restart; 129 facts/capability cũ giữ nguyên.

Dừng sau U1d.1. U1d còn audit editor/lobby với writer ngoài phiên và
import/restart v1/v2, khoảng 0,5–1 ngày công chưa gồm CI queue/phát hiện
lỗi; chưa đóng toàn U1. Sau đó W1 Windows 11 desktop thực (1–3 ngày khi
có môi trường), B1 báo cáo; U2 thay nội dung riêng vẫn là mở rộng sau.
Chưa đóng gói hoặc bàn giao beta.

## U1d.2 — kết thúc audit U1 trong phạm vi đã định

[Báo cáo và checklist U1d.2](../editor/custom-authoring-audit.md), source
`e1ae3ab`, [CI 49819707070](https://github.com/xuanthao260604-sys/idc/actions/runs/49819707070):
Windows/Ubuntu 7177 test/84 file; Linux/Windows 144 bước/131 browser
report, runtimeExceptions=0. Sửa giữ nháp v1 mới hơn lần Save bị mất phản
hồi; audit writer, import/export/cancel và restart editor/deck v1/v2.
130 report baseline/capability và dữ liệu/review/ảnh/store/unit test cũ giữ
nguyên. U1d.1 về phiên ghế cũng được chạy lại trong full platform.

U1d và U1 đóng trong phạm vi quái thường, ảnh tĩnh, ba mẫu Phép và các
gate đã định. Dừng sau báo cáo này. Tiếp theo W1 Windows 11 desktop thực
(1–3 ngày công khi có môi trường), rồi B1 báo cáo sẵn sàng beta. CI không
thay kiểm desktop; chưa đóng gói/bàn giao beta. U2 thay toàn bộ bài/hình
bằng nội dung riêng vẫn là mở rộng sau, giữ catalog cũ.

## W1.1 — công cụ chuẩn bị desktop

[Bộ chuẩn bị W1.1](../platform/windows-desktop-kit.md), source `b9c7346`,
[CI 50429252842](https://github.com/xuanthao260604-sys/idc/actions/runs/50429252842):
7181 test/85 file trên Ubuntu/Windows; Windows 144 bước/131 browser
report, giữ toàn bộ facts/capability cũ. Thêm workspace VS Code, dữ liệu
thử cô lập và biểu mẫu 14 ca not-run; khởi động 4 CLI qua workspace đã
được smoke trên Linux. App/engine/data/review/ảnh/store cũ không đổi.

Dừng sau chuẩn bị. W1 chưa được kiểm trên Windows 11 desktop thật và
chưa hoàn tất; còn thực thi 14 ca/thu bằng chứng trên máy Windows 11,
ước lượng 1–3 ngày công khi có môi trường, rồi B1. Không coi CI hoặc
prepare là desktop pass. Chưa đóng gói/bàn giao beta; U2 ở sau.
