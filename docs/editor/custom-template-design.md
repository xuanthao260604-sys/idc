# U1c.3a — thiết kế mẫu hiệu ứng custom và gate binding

Ngày 12/12/2026. Kế thừa U1c.2 `37f97b3`, code đã kiểm `94b1f9a`.
**Đã chốt thiết kế cho ba mẫu dưới đây; chưa triển khai schema v2,
binding hoặc activation custom. U1c.3 tổng thể còn mở.**
Mốc này chỉ tài liệu. Editor/project/pool/game custom hiện vẫn normal-only như
[U1c.2](custom-play.md); mọi review, dữ liệu và bài người dùng giữ nguyên.

## Ba mẫu đầu tiên

Chọn ba Normal Spell không cost/target/decision để dùng lại handler hiện
có. Mỗi mẫu có revision 1; tham số cố định do server sở hữu. Các ID trong
bảng là hợp đồng cho bước triển khai, chưa phải capability đang hoạt động.

| template.id | Hiệu ứng hiển thị do template sinh | Handler cố định | Căn cứ ngữ nghĩa trong repo |
| --- | --- | --- | --- |
| `draw-two` | Rút 2 lá cho người kích hoạt | `{handler:'draw',count:2}` | [Pot review](../../data/reviews/pilot.spell-effects.json), `official:55144522`, review revision 1 |
| `damage-800` | Gây 800 sát thương hiệu ứng cho đối thủ | `{handler:'inflict-damage',amount:800}` | [Ookazi review](../../data/reviews/ookazi.effects.json), `official:19523799`, review revision 1 |
| `gain-1000` | Hồi 1000 LP cho người kích hoạt | `{handler:'gain-life-points',amount:1000}` | [Dian Keto review](../../data/reviews/life-point-spells.effects.json), `official:84257639`, review revision 1 |

Nguồn là review/snapshot đã lưu trong repo, với format nguồn
`goat-2005-08-17` revision 4. Ngày 12/12 chỉ đối chiếu offline review,
fingerprint definition đang nạp và handler; ngày truy cập nguồn cũ trong
review được giữ nguyên. Bằng chứng current-reference/historical pending
giữ đúng giới hạn đã ghi ở [LP](../engine/life-point-spells.md) và
[Ookazi](../engine/ookazi.md).

Các review này là căn cứ tái dùng ngữ nghĩa/handler. Quyền dùng trong
custom phải đi qua chính sách và binding riêng bên dưới; không đổi
cardId/fingerprint trong review official để gắn vào bài người dùng.
Chọn giới hạn ba mẫu cho U1c.3 này. Các mẫu target/cost/choice, FLIP,
Trap/Counter, revival/control hoặc cơ chế mới cần mốc review riêng.
Không nhận script, URL handler, mô tả tự thực thi hoặc tham số tùy ý.

## Hành vi phải giữ khi nối engine

Cả ba là Spell thường, speed 1, từ tay hoặc ô Set của mình ở Main1/Main2
mở và đúng priority; từ tay cần ô trống. Được Set rồi kích hoạt cùng lượt
sau cửa sổ phản hồi theo core hiện có. Hai Pass mới xử lý; không áp kết
quả lúc chọn preview/Set/activation hoặc tiêu quota Normal Summon.

- Draw 2 cho phép kích hoạt khi Deck còn 0/1/2 lá. Rút tuần tự; hụt một
  lần rút thì thua `failed-draw`. Deck còn đúng 2 rút hết không tự thua
  ngay. Tay/identity của lá rút giữ riêng theo PlayerView.
- Damage 800 trừ LP đối thủ ở resolution, clamp về 0 khi lethal/overkill;
  ghi effect damage, không dùng battle damage hoặc đổi người nhận.
- Gain 1000 cộng cho controller, có thể vượt 8000; giữ kiểm safe integer
  của handler hiện có, không đặt trần LP mới.
- Source cleanup đúng một lần, Chain/context rỗng khi hoàn tất/terminal;
  sau terminal không xử lý thêm link/lệnh. Retry receipt không lặp hiệu
  ứng; action bị từ chối giữ snapshot. Bước triển khai phải kiểm lại các
  điểm này trên custom, kể cả khi handler official đã có test.

Căn cứ code: [planner](../../packages/engine/src/effect-plans.ts),
[spell entry/resolution](../../packages/engine/src/duel.ts),
[test thành phần cũ](../../packages/engine/src/spells.test.ts).
Không thêm luật LP/draw hoặc sửa engine để hợp thức hóa một template.
Nếu phát hiện handler chưa đáp ứng hợp đồng, ghi gap trước khi đổi scope.

## Project v2 và giữ dữ liệu cũ

Giữ nguyên schema/API/storage v1 và format `idc-custom-normal-v1`.
Schema v2 là nhánh opt-in riêng với project header/limits hiện có:
UUID chữ thường, revision local an toàn, title, retiredIds, tối đa 500
card/500 asset, 5000 retired ID, metadata UTF-8 2 MiB. Quy trình ảnh/bundle
tiếp tục dùng bộ verify U1b và tổng ảnh 24 MiB, bundle tối đa 40 MiB.

Card v2 là strict union:

| Loại | Trường cho phép thêm vào identity/name/text/revision/artwork | Điều kiện |
| --- | --- | --- |
| `normal-monster` | attribute/race/level/attack/defense như v1 | Không có template/effects/handler |
| `spell` | `subtype:'normal'`, `template:{id,revision:1}` | ID thuộc đúng ba mẫu; không có chỉ số quái hoặc count/amount do client gửi |

`origin` luôn custom, ID `custom:UUID`. File không được tự khai passcode,
verification/implementation/testing/legality, review, handler, descriptor
hoặc binding hash có thẩm quyền. Template không biết/revision cũ/field
lạ làm lỗi toàn lần nhập; không bỏ bớt lá, chọn mẫu gần giống hoặc fallback.
Giữ cơ chế tăng card/project revision, retired ID, lock/temp/sync/rename,
copy input trước enqueue và giữ file/snapshot khi I/O/UTF-8/schema lỗi.

V1 sang v2 là **Tạo bản sao dùng template** có preview/xác nhận và Save
riêng: project UUID mới, card UUID mới, revision do store gán; project v1,
retired IDs và mọi deck v1 không bị ghi lại. Asset đã kiểm có thể tham
chiếu lại cùng hash/UUID trong cache bất biến; giữ khai báo quyền ảnh.
Bản sao bắt đầu draft, không tự Save hoặc migrate file deck. V1 vẫn mở
đúng bằng đường hiện có; import envelope v2 được dispatch bằng version
rõ ràng và kiểm toàn bộ trước nhận. Phiên bản không biết từ chối giữ cũ.

Trong một project, đổi loại lá phải tạo ID mới và retire ID cũ; sửa tên,
ghi chú/ảnh hoặc chọn mẫu khác trên cùng loại Spell tăng revision bình
thường. Mọi sửa đổi sinh snapshot/pin mới; trận đang chơi giữ registry
cũ. Không dùng import để reset revision hoặc tái dùng ID đã retire.

## Chính sách review và fingerprint

Profile mới dự kiến `idc-custom-basic-spells-v1`, revision 1, chứa quái
thường và đúng ba mẫu. Dùng core rules đã review, deck min 40/copy 3,
không trộn official hoặc project khác. Đây là format custom, không chứng
nhận legality Goat cho bài người dùng hoặc nâng trạng thái dữ liệu nhập.

Server sở hữu catalogue template đã review, gồm ID/revision, schema,
handler cố định, descriptor và câu hiệu ứng chuẩn, scope profile, pin căn
cứ ngữ nghĩa, phiên bản capability thực thi. Không nạp catalogue/review
từ JSON người dùng. Catalogue cần trạng thái đã triển khai/kiểm chứng
phù hợp trước khi compiler cấp runtime binding; tài liệu này chưa cấp.

Review là cho lớp template cố định: tên/ghi chú/ảnh có thể do người dùng
tạo trong schema mà không yêu cầu duyệt thủ công từng lần đổi tên.
Mỗi lần compile vẫn phải sinh binding server-owned cho **đúng definition
và revision hiện tại**, không dùng lại giấy phép của definition cũ.

Compiler tiếp tục từ chối hai definition cùng tên chuẩn trim/NFC, kể cả
khác loại, để giữ quy tắc một tên chuẩn/một definition của pool hiện có.
Compiler phải tính riêng và đưa đủ vào pool/registry fingerprint:

1. `authoringSha256`: canonical toàn snapshot v2, kể cả revision,
   title/retired ID/metadata/quyền ảnh; thứ tự ID xác định.
2. `definitionSha256`: canonical toàn compiled CardDefinition đã parse,
   theo [definitionFingerprint](../../packages/engine/src/spell-review.ts).
   Spell descriptor speed 1 và tham số sinh từ template, đồng nhất handler.
3. `policySha256`: catalogue được server tin cậy, gồm revision/scope,
   handler/descriptor/text/schema, pin căn cứ và capability version.
4. `bindingSha256`: project/card ID và revision, hash authoring của lá/
   metadata ảnh, compiled definition hash, template ID/revision (normal
   dùng capability normal với handler null), policy hash, format và
   core registry/capability reference thực tế.
5. Registry/pool SHA bao trùm các thành phần trên cùng rules và toàn bảng
   handler/binding; không chỉ hash ID mẫu hoặc các số revision tự khai.

Canonical JSON sort key; giữ thứ tự array có ý nghĩa, sort theo ID đối với
tập definition/asset. Không dùng locale/đường dẫn/mtime/OS để tạo hash.
Không normalize/cắt bớt input sau khi pin mà không tính lại fingerprint.
Thay text/ảnh dù card revision bị giữ nguyên trong file nhập vẫn phải
được phát hiện; thay handler/policy dù tên/template revision không đổi
cũng phải làm pin cũ không khớp.

Binding runtime được sinh sau kiểm schema và policy, không nhận từ file
nhập. Một field `reviewed:true`, review JSON official sao chép, template
ID đúng nhưng handler sai, hash/policy cũ hoặc thiếu triển khai đều không
đủ điều kiện. Không dựng sources/evidence URL giả hoặc gán verified/legal
cho definition để vượt gate [createRegistry](../../packages/engine/src/registry.ts).
Compiler/profile custom riêng theo hướng U1c.1 giữ gate official nguyên
vẹn; metadata pending/not-started/not-run và capability runtime hiển thị
tách biệt như hiện có. Thêm binding không tự chứng minh kiểm thử từng lá.

```mermaid
flowchart LR
  A[Project v2 đã lưu] --> B[Strict schema và ảnh]
  P[Catalogue template do server sở hữu] --> C[Kiểm policy và capability]
  B --> C
  C --> D[Compile definition và binding mới]
  D --> E[Pool SHA và pin deck v2]
  E --> F[Kiểm snapshot trước tạo trận]
  F --> G[Registry bất biến cho trận]
```

## Deck, UI và giới hạn Chain

Deck v2 có schemaVersion 2/kind riêng, format mới và pool header gồm
projectId/projectRevision/SHA cùng policy ID/revision/SHA. Mỗi pin có ID,
card revision, definitionSha256 và bindingSha256 do server tính, kể cả
normal. Lưu trong đường snapshot hiện có, với profile/policy nằm trong
SHA. File v1 giữ nguyên; không tự diễn giải pin v1 như pin có template.
Nhập v2 khác pool/policy hoặc stale binding giữ draft/file cũ. Preview,
Save, lost-response check và lock/concurrent writer giữ semantics U1c.2.

Editor chọn loại/mẫu bằng danh sách đóng, cho sửa tên/ảnh/ghi chú riêng;
câu hiệu ứng được sinh và hiển thị riêng, readonly. Văn bản người dùng
không được trình bày như tham số có hiệu lực hoặc lệnh. Preview/nhập/
hủy chưa cấp binding active, Save chưa thay trận đang chơi. Open/start
kiểm lại source, policy, asset và deck pin trước thay context; lỗi giữ
trận trước. UI server catalog phải lấy capability từ binding thực.

Pool chỉ normal và Normal Spell; không có FLIP/Trigger, Trap/Counter,
Quick-Play hoặc handler sinh thêm activation. Normal Spell không được
phản hồi khi Chain đã mở và không có activation trong resolution. Vì
vậy Chain của profile này tối đa **một link** theo tập capability đó;
đây không phải luật giới hạn Chain chung. Không mang bound tám link hoặc
review Seven v6 của pool official sang custom. Có nhiều bản sao/mẫu cùng
handler chỉ tạo các activation riêng theo lượt/priority, không làm tăng
độ dài một Chain. Bước triển khai phải kiểm invariant này ở gate/discovery/
preview/engine/adapter, không chỉ ẩn nút trên UI.

## Ma trận nghiệm thu trước bật runtime

Đây là **ca phải bổ sung**, không phải kết quả đã chạy cho template custom.

| Nhóm | Bằng chứng bắt buộc |
| --- | --- |
| Schema/migration | V1 nguyên byte/mở như cũ; fork v2 có ID mới, chỉ Save có chủ ý; kind/field/template/revision sai, official ID/passcode/review injection, corrupt UTF-8/JSON, cancel/lock/I/O giữ dữ liệu và deck/ảnh cũ |
| Binding/policy | Hash drift cả khi giữ revision; đổi handler/descriptor/policy/core, thiếu capability, policy có template chưa triển khai; all-or-nothing compile và stale deck/registry rejection |
| Engine | A/B × Main1/Main2 × tay/Set, same-turn Set, hai Pass và đúng priority, ô đầy/sai actor/phase, source/cleanup đúng một lần, summon quota không đổi, không chain thêm speed 1 |
| Draw/LP | Deck 0/1/2/đủ; damage nonlethal/800/overkill/1 LP; gain qua 8000 và safe integer; đúng recipient, terminal/concede, lệnh sau terminal không đổi state |
| Adapter/HTTP | Preview cancel; generated effect/capability đúng; retry/stale/raw/cross-seat handle, missing source/policy/deck/asset, không lộ tay/lá rút/bài úp/journal/binding nội bộ |
| Browser | Tạo/fork và sửa mẫu, nhập/xuất project+ảnh và deck v2, lỗi/cancel/lost-save giữ draft; Set/kích hoạt từng mẫu qua UI thật, hành trình nhiều lượt, restart, chuột/bàn phím và 1440/390 px |
| Platform/regression | Full unit + kiểm bắt buộc Linux/Windows theo source cuối; fixture project/deck/binding do Linux xuất được Windows đọc/hash khớp; đối chiếu artifact/raw log/mọi browser report, giữ golden và facts cũ hoặc giải thích thay đổi có chủ ý |

## Điểm dừng, ước lượng và bằng chứng phiên này

| Mốc | Điều kiện kết thúc | Ước lượng công sức |
| --- | --- | --- |
| U1c.3a — chu kỳ này | Chốt ba mẫu, schema/fork/binding/profile, ranh giới Chain và checklist; source anchors đối chiếu đúng | Khoảng 0,25 ngày |
| U1c.3b — kế tiếp | Schema/store v2 và fork giữ v1; catalogue/gate/compiler/pin và ca logic/HTTP/Windows đạt trước bật frontend mới | 0,5–1 ngày |
| U1c.3c | Editor/preview/game cho ba mẫu; browser và artifact cùng source đạt, đóng U1c.3 trong phạm vi này | 0,5–1 ngày |

Còn khoảng **1–2 ngày công** cho 3b/3c, thay ước lượng cũ 0,5–1 ngày cho
toàn 3: kiểm code cho thấy phải có schema/fork tương thích v1 và binding/
policy pin riêng trước UI. Đây là cập nhật do công việc tích hợp, không
thêm handler/luật mới. Chưa gồm CI queue hoặc phát hiện lỗi cần sửa.
U1d audit còn khoảng 1 ngày; W1 Windows 11 desktop thực 1–3 ngày khi có
môi trường, rồi B1 báo cáo. U2 thay toàn bộ nội dung riêng giữ ở sau;
không xóa catalog cũ. Đóng gói/bàn giao beta chỉ khi người dùng yêu cầu.

Đã đối chiếu offline ba review/definition/handler bằng registry hiện có
và ghi pin nguồn ở phụ lục. Mốc này không chạy thêm unit/browser hoặc
gán số ca mới cho template. Đã xác nhận lại CI `48971840005` success trên
source `94b1f9a` và kiểm lại ZIP/raw evidence đã lưu của U1c.2: 7088 test/
80 file, Windows 140 bước/128 report; đó là bằng chứng cho code U1c.2,
không phải bằng chứng runtime template. Code hiện không đổi; commit này
chỉ tài liệu [skip ci]. Dừng sau U1c.3a; chưa mở U1c.3b cùng chu kỳ.
Windows 11 desktop vẫn chưa kiểm; chưa đóng gói hoặc bàn giao beta.

## Pin căn cứ ngữ nghĩa đã đối chiếu

Các hash dưới là definition official hiện có được review pin; dùng để
kiểm căn cứ, không thay cardId thành custom và không coi là binding mới.
Policy/binding/registry SHA của profile v2 sẽ được tính ở bước triển khai.

- Pot: `e267b070ff9477b340042761d189b221e471910a10cf9571ce4a770db22e7909`.
- Ookazi: `834b4eee8335d5e15da679820bd89d728327b5b7f2dee1dd9be895a7e0180bac`.
- Dian Keto: `e9fafe2761bde56cd0a75bd820de9bbcbe173a944e92254cf6380e8fbf97fdbb`.

SHA-256 nguyên file review đọc ở mốc này (giữ nguyên file):

- pilot.spell-effects.json: `32789a501e28de0dce707c9789bbf6ef246a3599a76b91c0b999e3d660cb5430`.
- ookazi.effects.json: `0da12c7b1b50c82fd8cf0664d95fa3d6064a4ca15bf86852efb8553e28027938`.
- life-point-spells.effects.json: `8345ed573f8883806368fd85c6b7e627151a53d9552b3fbce48535bcd425d0fa`.
