# U1c.3b — backend project v2 và binding ba mẫu

Ngày 12/12/2026. Kế thừa thiết kế [U1c.3a](custom-template-design.md)
`0917b23`. Bước này thêm thư viện và HTTP backend programmatic cho ba mẫu
`draw-two`, `damage-800`, `gain-1000`. Editor/CLI/phòng custom hiện tại vẫn
normal-only; UI mới nằm ở U1c.3c. Không sửa engine, review official hoặc
gán trạng thái dữ liệu người dùng thành verified/tested.

## Store/fork v2

`tools/custom-template-project.ts` là schema/store riêng, không thay API
v1. Card union strict normal/spell thường; Spell chỉ nhận template ID
trong danh sách đóng và revision 1, không nhận count/amount/effects/code/
handler/review/passcode/status. Header schemaVersion 2, UUID chữ thường,
card/project revision safe integer, metadata 2 MiB và limits như thiết kế.
Đổi loại cần ID mới, template khác cùng loại tăng card revision; retired
ID không dùng lại. Import không cấp quyền thay clock local.

`forkCustomTemplateProject` đọc snapshot v1 đã lưu, tạo project/card UUID
mới, giữ nội dung/asset/quyền ảnh, trả draft frozen revision 0. Không ghi
file v1 hoặc v2. Backend fork kiểm expectedSourceSha256 trước nhận; Save
riêng mới ghi project revision 1/card revision 1.

V2 dùng `projects-v2/<UUID>/custom-project.json`, v1 vẫn ở `projects/`.
Đây là lựa chọn đường lưu để editor v1 hiện có không đọc nhầm file schema
v2 lúc startup. Không quét/convert/sửa v1. Bundle v2 có envelope version 2,
project v2 và PNG base64 đúng metadata; verify toàn bộ trước publish cache/
trả preview, không tự Save hoặc đăng ký project lạ qua GET/import.
Upload/import có thể để lại cache orphan như U1b; chưa có GC.

Store sở hữu input trước enqueue, queue/lock wx, so toàn snapshot disk
kể cả cùng revision; temp/write/sync/close/rename rồi mới commit memory.
Corrupt JSON/UTF-8/version/ID, I/O/foreign lock/conflict/missing saved file
giữ snapshot/file. BOM đọc được. Không tự phục hồi lock sau crash hoặc
tái tạo file đã lưu bị xóa ngoài store. Directory là cấu hình Node tin cậy.

## Policy/compiler/pin

`tools/custom-template-policy.ts` chứa catalogue code-owned, fixed handler,
descriptor speed 1, generated text, scope/capability version và source
review/definition pins. `verifyCustomTemplateSources` kiểm offline đúng
ba review/bundle/fingerprint/handler, format nguồn revision 4. Hash file
review dùng LF sau normalize CRLF của checkout; không thay file nguồn.
Compiler và backend preflight fail closed khi nguồn drift. Không đọc
policy từ JSON người dùng hoặc cần truy cập CI/nguồn luật online lúc chơi.

`tools/custom-template-pool.ts` compile project đã lưu vào format riêng
`idc-custom-basic-spells-v1` revision 1. Có normal và đúng ba mẫu, không
Trap/Counter/FLIP/continuation. Chain tối đa một link theo capability này,
không áp bound tám link official. Metadata pending/not-started/not-run,
legality unverified; copy 3 là chính sách custom. Đếm capability riêng
với 17 hiệu ứng official hiện có, không tự tăng số bài official đã nhập.

Canonical JSON sort key, definitions/assets/retired ID sort theo ID.
Pool chứa authoring SHA, policy SHA, definition fingerprint đầy đủ,
binding SHA từng card (raw authoring/asset, project/card revision,
template/handler, policy/format và core registry reference), rồi registry
SHA gồm rules/card/handler/binding. Thay nội dung/ảnh dù giữ revision hoặc
thay policy/handler vẫn làm pin cũ không khớp. Không hash OS/path/mtime.

Text effect/descriptor sinh từ policy; text tác giả nằm dưới nhãn ghi chú
riêng, không được diễn giải thành mã/hiệu ứng. Catalogue không nhận override
qua compiler. Registry/binding/pins freeze sâu, sở hữu bản sao; compiler
kiểm toàn bộ rồi mới trả pool. Compiler kiểm metadata ảnh; backend kiểm
byte ảnh bằng asset store U1b trước compile/start/export hoặc Save.

`tools/custom-template-decks.ts` lưu schemaVersion 2/kind riêng với format,
project/pool và policy header; mỗi pin có ID, revision, definitionSha256,
bindingSha256. Hai deck Save chung, min 40/copy 3/không tự thêm trần 60.
Store mới rỗng revision 0, không tự tạo starter hoặc file. Import v1,
khác pool/policy/pin hoặc stale binding bị chặn. File nằm ở
`play-decks-v2/<projectUUID>/<poolSHA>/custom-decks.json`; giữ mọi deck v1
và snapshot trước, không auto rebase. Giữ queue/lock/CAS/revision/atomic IO.

## Backend API, chưa nối frontend

Factory `createCustomTemplateBackend(directory, sourceRoot?)` trong
`tools/custom-template-backend.ts` không tự listen, không có CLI/HTML.
Caller Node tin cậy phải listen loopback. SourceRoot là cấu hình local
cho preflight nguồn, không phải trường HTTP. Host/Origin/token, JSON và
body limits được kiểm; image raw tối đa 8 MiB, bundle tối đa 40 MiB.

| Endpoint | Hành vi |
| --- | --- |
| GET `/api/template/session` | token, version, gameVersion, policy reference, project v2/issue; không mở hoặc tự sửa file |
| GET `/api/template/source?projectId=...` | v1 source và SHA cho preview fork |
| POST `new` / `open` / `fork` dưới `/api/template/` | intent explicit, tạo context/draft, chưa ghi JSON; fork trả cả draft và baseline rỗng |
| POST `save` | version + expectedRevision + project; kiểm ảnh, Save local clock; vô hiệu compiled pool/deck cache, giữ trận đang chơi |
| GET `project` (tùy `fresh=1`) | đọc snapshot; refresh chỉ nhận sau validation, file missing/corrupt giữ snapshot cũ |
| POST `image` / `import`, GET `export` | image/bundle thật, token/version và size; import trả draft, export chỉ bản đã lưu và disk chưa drift |
| POST `compile` | projectRevision đúng, source policy + ảnh hợp lệ; trả compiled catalog/capability và deck snapshot, chưa tạo trận |
| POST `decks/save` / `decks/import`, GET `decks/export` | version/poolSHA/revision guards; import preview, export bản lưu đúng pins |
| POST `start` | version, projectRevision, poolSHA, deckRevision và gameVersion; đọc lại policy/project/ảnh/deck trước tạo game thay thế |

POST chuẩn bị dùng `X-Template-Token`; image raw thêm `X-Template-Version`.
API JSON có trường `version`. Lỗi giữ dữ liệu; version stale trả conflict.
Read/check/write/start serialize trong backend để không nhận nửa context
từ request khác. Không trả registry/binding internals qua game view.

Sau start, backend delegate `/api/seat`, `/api/view`, `/api/command`,
`/api/reset` vào server/adapter hiện có với cookie `ygo_custom`; chưa serve
HTML hoặc `/api/catalog`. Chuẩn bị trả cả hai deck, không là màn riêng tư
theo ghế; game view giữ riêng tay/bài úp/journal. Không có online/auth.
gameVersion là nonce tương tác: tăng cả với command/reset attempt/retry,
không phải engine stateVersion. Trước start thay trận, client phải đọc lại
session để thấy tương tác mới; nonce stale giữ trận cũ. Lưu project/deck
không đổi registry hoặc deck đã pin của trận đang chơi.

## Kiểm chứng và điểm dừng

**U1c.3b đạt trong phạm vi thư viện và HTTP backend programmatic cho ba
mẫu cố định. U1c.3c UI/editor và U1 tổng thể còn mở.**
Code `488abb15d64e7d3384dd133025f0104360f656da` tại [CI 48987032569](https://github.com/xuanthao260604-sys/idc/actions/runs/48987032569), attempt 1.
Ubuntu job `150672773977`, Windows job `150672773662` completed/success;
đã đọc checkout SHA đúng source ở cả hai job. Local/Ubuntu/Windows đạt
**7168/7168 test trong 82 file**, thêm 80 ca trong hai file:
`tools/custom-template.test.ts` 71 và
`tools/custom-template-backend.test.ts` 9. 80 suite cũ giữ nguyên số ca;
typecheck, data/build, vanilla/mixed smoke đạt. Không sửa test/golden cũ.

71 ca thư viện/engine gồm fork v1/ID mới/frozen draft, Save/reopen local
clock, strict fields/template/passcode/review/status, immutable kind,
retire/reuse, caller input copy, competing writer/lock/same-revision
external edit/missing file, IO recovery, corrupt JSON/UTF-8/version/ID,
BOM/overflow/size/reference; policy/capability/handler drift, source review/
definition pin (kể cả checkout CRLF), generated text/descriptor/status và
empty response maps; canonical/owned snapshot/hash drift khi giữ revision,
asset metadata đổi binding dù compiled definition không đổi, stale deck/
policy/v1 rejection và file preservation. Compiler asset metadata không
được gọi là byte ảnh đã verify; lớp backend thực hiện việc đó.

24 ca activation = A/B × Main1/Main2 × tay/same-turn Set × ba mẫu; kiểm
hai Pass mới có hiệu ứng, đúng recipient/count/amount, cleanup nguồn một
lần, quota không đổi, từ chối response speed 1 giữ state. Thêm draw Deck
0/1/2 cho hai ghế, damage LP 1/799/800/801/8000, safe integer gain/concede,
wrong actor/phase/injected cost/target/occupied slot, changed registry.
Đây là fixture board/LP/deck trước hành trình, không gọi là new-game tự
nhiên hoặc browser. Sau setup chỉ dùng lệnh engine; kiểm input/invariant
và terminal theo các ca tương ứng.

9 ca HTTP chạy server thật trên path Unicode: source SHA/fork draft chưa
Save, v1 file và editor startup giữ nguyên khi có projects-v2, bundle ảnh
thật/ảnh hỏng/import preview/export/no autosave, upload token/version,
compile/catalogue và deck pins, concurrent/stale write/policy injection,
external writer, source thay giữ revision/missing/corrupt/ảnh hỏng giữ
trận, reopen sau restart, token/Origin/content/body/UUID guards và không
serve UI hoặc `/api/custom/*`. Một ca tạo Deck chỉ chứa Spell tự tạo hợp lệ từ
ba lớp template qua API rồi start game thật, chọn ghế A/B, chuyển phase,
activate từ handle, hai Pass, private view và retry receipt. Không sửa
board giữa ca HTTP đó; không tuyên bố kiểm đủ ba mẫu qua browser/HTTP
hoặc mọi parity. Retry không đổi engine stateVersion/hiệu ứng; gameVersion
nonce tương tác của backend có thể tăng như hợp đồng trên.

Fixture `tools/fixtures/custom-template-portable.json` thực tế được Node
trên Linux xuất từ store/compiler/deck v2, không tái sinh trên Windows.
Cả Linux/Windows đọc project, policy/pool SHA và 80 pin, export khớp đúng
UTF-8 JSON LF từ fixture. Pool SHA
`c82afa9a7541658c41df3dce4649794bd49437b13f72e5b2338979039b11af46`,
policy SHA
`1052fe0db46e354757602b7817d5cddb7b3350636e66e6552a8ef01cc8c9efbb`.
Fixture portable không có ảnh; PNG trong ca HTTP tái dùng fixture U1b
có byte thật và được asset store kiểm, không bịa artwork người dùng.

Artifact `windows-validation-48987032569-1`, ID `16622549628`;
ZIP SHA-256 khớp metadata GitHub:
`0a135b0fc6048bae64bc75b243d8c8ac44afeb2390197ac3bb9337a099794410`.
Report `2026-12-12T14-43-35-382Z-6316/report.json`.
Windows win32/x64, OS 10.0.26100, Node 24.19.0,
npm 11.17.0, Edg/158.0.4370.61: **140/140 bước, 128/128 browser report**,
runtimeExceptions=0. Đã đọc đủ 140 raw step log, đối chiếu JSON browser
với report/count/platform/version/exception. Baseline U1c.2 code `94b1f9a`,
artifact `windows-validation-48971840005-1` lưu từ chu kỳ trước, ZIP/hash
khớp metadata đã lưu: 140 step ID/thứ tự và toàn bộ 128 bộ browser facts
giữ nguyên khi bỏ riêng browserVersion, capabilities.log nguyên byte.
Không thêm mode browser hoặc đổi timeout workflow. Các browser này kiểm
official/editor/normal custom cũ, không là UI template v2 mới.

Local Linux chạy full unit/HTTP/engine, typecheck/data/build/smoke; không
chạy lại bộ 140 bước tổng hợp Linux hoặc thêm browser template. Không lấy
số Windows điền thay Linux. Không lấy Windows CI thay Windows 11 desktop.
Hash so `0917b23` xác nhận mọi code engine/protocol/UI/server/store v1,
data/review/evidence, hình/frame/back, deck nguồn, test/golden cũ,
package/lockfile/workflow/validator nguyên byte. Chỉ thêm module/fixture/
test/tài liệu v2 và nối README/roadmap; không thêm hoặc nâng dependency.
Official capability vẫn 112 định nghĩa/95 quái thường/17 hiệu ứng/13 scope;
không cộng ba template custom hoặc fixture vào dữ liệu/hiệu ứng official.
Commit chốt sau CI chỉ tài liệu [skip ci]; evidence code thuộc `488abb1`.

Lúc phát triển đã sửa thứ tự key policy/revision của snapshot deck để
CAS so disk không tạo conflict giả; helper test HTTP phân biệt preview
deck với snapshot file có revision. Không sửa engine, review hoặc giảm
assertion cũ. Bộ release chạy đủ 80 ca mới sau các chỉnh sửa; không dùng
log targeted thất bại trước đó làm kết quả chốt.
Dừng sau U1c.3b. Tiếp theo U1c.3c nối editor/fork/preview/game UI và hành
trình browser ba mẫu, khoảng 0,5–1 ngày công; U1d audit và W1 Windows 11
desktop còn mở. windows11DesktopVerified=false. Chưa đóng gói/bàn giao beta.

Đây là backend API/engine, không phải kiểm UI template. Bộ browser hiện
có vẫn là hồi quy official/editor và normal custom U1c.2. U1c.3c tiếp
theo nối UI/editor/fork/preview/game và audit browser cho ba mẫu, dự kiến
0,5–1 ngày công; U1d audit toàn U1, W1 Windows 11 desktop thực còn mở.
Chưa đóng gói hoặc bàn giao beta.
