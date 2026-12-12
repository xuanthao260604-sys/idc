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

Đang chốt regression và CI/artifact đúng source; chưa nghiệm thu U1c.3b.

Đây là backend API/engine, không phải kiểm UI template. Bộ browser hiện
có vẫn là hồi quy official/editor và normal custom U1c.2. U1c.3c tiếp
theo nối UI/editor/fork/preview/game và audit browser cho ba mẫu, dự kiến
0,5–1 ngày công; U1d audit toàn U1, W1 Windows 11 desktop thực còn mở.
Chưa đóng gói hoặc bàn giao beta.
