# U1c.1 — pool quái thường và deck custom có pin

Ngày 12/12/2026, kế thừa U1b `35e6cdc`. Đây là bước nền tảng thư viện
Node của U1c, chưa phải nghiệm thu toàn bộ U1c hoặc UI chơi bài custom.
Không đổi loader/catalog official, review v6, editor U1b, deck A/B cũ,
engine/protocol hoặc hình/frame/back người dùng.

## Phạm vi và điểm dừng

U1c được tách để mỗi bước có thể kiểm chứng riêng:

| Bước | Đầu ra và điều kiện kết thúc | Ước lượng công sức |
| --- | --- | --- |
| U1c.1, chu kỳ này | Pool normal-only từ snapshot đã lưu; deck riêng pin nội dung/revision; lỗi giữ dữ liệu; hành trình engine/adapter thật và Windows CI | 0,5 ngày |
| U1c.2 | Nối project/pool/deck normal-only vào ứng dụng riêng hoặc chế độ explicit opt-in; chọn pool, lưu/mở deck, ảnh đã verify, khởi tạo trận và thao tác UI thật; không đè deck official | 0,5–1 ngày |
| U1c.3 | Hợp đồng template/review custom theo definition/handler/revision thật; chỉ mở mẫu đã có căn cứ/handler và ma trận kiểm; không eval text/code, không tự thừa hưởng pin official hoặc bound tám link | 0,5–1 ngày, cập nhật sau thiết kế |

Các bước nằm trong U1c 1,5–2,5 ngày công dự kiến, chưa gồm U1d audit
1 ngày và W1 Windows 11 desktop thực 1–3 ngày khi có môi trường. Đây là
ước lượng công sức, không phải thời điểm phát hành hoặc số chu kỳ cố định.
Nếu thiết kế template đòi sửa handler/luật hoặc đổi scope, báo tác động
trước khi thực hiện. Dừng sau U1c.1; không tự mở U1c.2 trong chu kỳ này.
Chưa đóng gói hoặc bàn giao beta.

## Pool explicit opt-in

`tools/custom-normal-pool.ts` xuất `createCustomNormalPool(project)`.
Nhận đúng schema U1a: project revision >0, ít nhất một quái thường, UUID
chữ thường; không nhận official ID/passcode, effect/handler/code hoặc các
cờ do file tự khai. Hàm là API cho caller Node đáng tin, không phải HTTP
endpoint, không tự quét hoặc đưa project vào game khi import module.

Pool dùng format riêng `idc-custom-normal-v1`, revision 1; sao chép rules
core đã review từ registry rỗng theo profile Goat hiện có. Đây là chính
sách chơi custom dùng core đó, không tuyên bố bài custom hợp lệ theo
cutoff/banlist official. Main Deck tối thiểu 40, không tự thêm trần 60;
tối đa ba bản sao mỗi định nghĩa. Pool từ một project, không merge với
official hoặc project khác. Tên trim/NFC phải duy nhất để ID nhân bản
cùng tên không thành cách vượt copy limit; lỗi không sửa project nguồn.

Constructor chỉ cấp capability `custom-normal-monster-v1`. Không có
spell/flip/trap/counter handler, continuation hoặc boundedCounterReview.
Không có effect activation mới. Registry được tạo riêng phù hợp hợp đồng
engine hiện có, không sửa gate official để nhận definition custom.

Definition runtime giữ `origin=custom`, UUID/revision, tên/text/stats;
`textBasis=custom`, sources/effects rỗng, verification=pending,
implementation=not-started, testing=not-run, legality=unverified.
`maxCopies=3` là chính sách của format custom, không phải kết luận legality
official có evidence. Không bịa nguồn hoặc tự gán passing/verified cho mỗi
lá do người dùng nhập. Capability engine và kết quả kiểm thử được ghi
riêng; văn bản kể cả trông như hiệu ứng vẫn chỉ là text.

Snapshot pool freeze sâu, sở hữu bản sao. SHA-256 gồm phiên bản capability,
format custom, reference/revision registry core, rules và toàn project
(cả revision, title, retired ID, metadata/quyền ảnh), sắp thứ tự ID để
không lệ thuộc thứ tự danh sách. Mỗi pin bài gồm ID, revision và SHA-256
nội dung authoring cùng metadata ảnh tham chiếu. Import đổi chỉ số nhưng
giữ revision cũ vẫn làm pin/hash khác; không chỉ tin số revision.

Mốc này không đọc/verify byte ảnh hoặc phát artwork URI vào engine.
Metadata ảnh tham gia pin là thông tin snapshot, không phải bằng chứng
ảnh thật hợp lệ. U1b đã có bộ verify byte riêng; U1c.2 phải dùng lại bộ đó
trước render/serve ảnh. Pool không tuyên bố quyền ảnh được xác minh.

## Deck pin và lưu trữ riêng

`pinCustomNormalDeck(pool, ids)` validate kích thước/copy/ID và trả pin
freeze; `resolveCustomNormalDeck(pool, pins)` kiểm revision/hash rồi mới
trả ID để truyền cho `createDuel`. ID official, custom ngoài pool hoặc
pin đã cũ bị từ chối. Deck chứa bản sao cùng một ID, không tạo definition
mới cho từng instance. Engine vẫn tạo instance riêng như trước.

`createCustomNormalDeckStore(pool, directory?)` trong
`tools/custom-normal-decks.ts` dùng bộ nhớ khi thiếu directory; directory
là cấu hình Node đáng tin, không lấy từ JSON/HTTP. File duy nhất
`custom-decks.json` chứa schema/kind, format, projectId/projectRevision/
pool hash, revision local và hai deck pin a/b. Không dùng `a.json`,
`b.json` hoặc sửa `custom-project.json`.

Store mới có revision 0 và hai danh sách rỗng, chưa playable/chưa lưu;
không bịa starter deck từ project không đủ 40 lá. `save(expectedRevision,
{a:ids,b:ids})` yêu cầu cả hai deck hợp lệ, commit hai deck một lần;
`get()` trả snapshot freeze, `export()` chỉ cho bản đã lưu. Không có
autosave, default fallback hoặc tự tạo file lúc mở store mới.

`importText(expectedRevision,text)` strict schema, UTF-8 JSON tối đa
2 MiB, đúng format/pool và mọi pin. Revision trong file nhập không thay
clock local. Nhập khác project/snapshot hoặc pin cũ bị chặn, không tự
rebase/merge hoặc thay định nghĩa để làm file khớp. Đổi project kể cả chỉ
title/revision làm deck cần xử lý explicit ở bước sau; bản cũ giữ để
kiểm tra/xuất/sao lưu từ store snapshot cũ. Chưa có UI migration.

Queue sao chép input trước enqueue; expected revision và file lock `wx`
chống hai writer. Trước ghi so toàn snapshot disk, kể cả sửa ngoài giữ
revision. Temp exclusive, write/sync/close/rename rồi mới đổi bộ nhớ.
Không lấy lock của writer khác. Lỗi nhập, I/O, file hỏng/mất hoặc conflict
giữ snapshot/file hiện có; queue vẫn nhận retry. File đã lưu bị xóa ngoài
store không bị tạo lại âm thầm khi save. Startup file corrupt JSON/UTF-8,
revision 0 hoặc pin/pool cũ từ chối và không rewrite; BOM hợp lệ đọc được.

Revision tối đa Number.MAX_SAFE_INTEGER chặn lần ghi tiếp. Không tự dọn
lock còn sau crash; chỉ xử lý sau khi xác nhận writer đã dừng. Không
tuyên bố database online hoặc atomic transaction chung với project/ảnh.
Mất phản hồi sau rename cần đọc lại file, không suy ra save thất bại.

## Kiểm chứng

**U1c.1 đạt trong phạm vi thư viện pool/deck normal-only. U1c tổng thể
chưa hoàn tất; chưa có UI custom gameplay hoặc template hiệu ứng.**
Code `8336188162a56c0856c51a9fbc183c5ce229d5f0` tại [CI 48939377841](https://github.com/xuanthao260604-sys/idc/actions/runs/48939377841), attempt 1.
Ubuntu job `150520344095`, Windows job `150520344408` completed/success;
đã đọc log checkout khớp source ở cả hai job.
Local, Ubuntu CI và Windows CI đạt **7077/7077 test trong 79 file**,
gồm 45 ca mới `tools/custom-normal-pool.test.ts`; 78 suite cũ giữ nguyên
số ca. Typecheck, data/build, vanilla và mixed smoke đạt.

45 ca gồm constructor/namespace/status riêng, cấm giả official/effect/
handler/verification/passcode, tên chuẩn trùng, owned copy/freeze và hash
đổi dù giữ card revision, metadata ảnh, pin cũ/ID ngoài pool/copy/deck size,
63 lá không áp trần 60; import/export/reopen Unicode/BOM, hai deck commit
cùng lần, caller mutation, queue/revision/lock/competing store, file sửa
ngoài giữ revision, IO/mất file/corrupt JSON-UTF8, overflow và pool đổi.
Fixture project Unicode/hai deck do Linux xuất sẵn được Windows đọc đúng
pool hash và cả 80 pin, export khớp cấu trúc/nội dung JSON; không so raw
whitespace hoặc tái sinh fixture.
Deck/project sentinel cạnh bên giữ nguyên; test không truy cập dữ liệu
người dùng thật. Metadata ảnh trong ca pool không được gọi là ảnh đã verify.

Hai ca engine bắt đầu từ createDuel nguyên vẹn, luân phiên A/B đi trước,
LP 8000 và board trống; deck/seed đầu vào tái lập. Draw/phase/Summon/quota,
chuyển lượt 1–3, direct attack trừ đúng ATK và concede bằng lệnh thật,
không sửa board/state giữa hành trình; kiểm invariant và input không đổi.
Hai ca adapter Set từ handle, từ chối handle tay đối thủ, ẩn definition
bài úp với đối thủ và retry receipt không làm thêm lần. Một ca giữ state
cũ khi registry đổi, dù source card revision không đổi. Đây là API
engine/adapter, không tính thành browser hoặc hành trình UI custom.

Artifact `windows-validation-48939377841-1`, ID `16602598820`;
ZIP SHA-256 khớp metadata GitHub:
`50b4b0633c4e11ae0c98b8006a9f9b10474391f27fe2aa93a37dbabe6221a3f2`.
Report `2026-12-12T06-02-34-688Z-4820/report.json`.
Windows win32/x64, OS 10.0.26100, Node 24.19.0,
npm 11.17.0, Edg/158.0.4370.61: **138/138 bước, 127/127 browser report**,
runtimeExceptions=0. Đã đọc đủ 138 raw step log, kiểm status/exit code và
mọi JSON browser khớp report/count/platform/version/exception. Baseline
U1b code `d56c7ab`, artifact `windows-validation-48933785768-1` lưu tại
chu kỳ trước, ZIP cũng khớp metadata/hash đã lưu: giữ đúng 138 step ID/
thứ tự và toàn bộ 127 bộ browser facts khi bỏ riêng browserVersion;
capabilities.log nguyên byte. Không thêm browser mode hoặc sửa timeout.

Chu kỳ này không chạy lại 138 bước tổng hợp Linux; local Linux chạy full
unit/engine/adapter và typecheck/data/build/smoke. Windows chạy đủ bộ
browser official/editor U1b, không gọi đó là kiểm UI gameplay custom mới.
Không lấy Windows CI thay bằng chứng Windows 11 desktop thực.

Hash mọi file tracked trước mốc xác nhận engine/protocol/runtime/beta UI,
editor/project/assets U1a/U1b, tests/golden cũ, dữ liệu/review/evidence,
hình/frame/back, deck nguồn, package/lockfile và workflow nguyên byte so
`35e6cdc`. README/roadmap chỉ nối thêm. Chỉ thêm hai module, một file 45
ca test, fixture portable và tài liệu; không đổi dữ liệu hoặc assertion
cũ để cho test qua.
Official capability vẫn 112 định nghĩa/95 quái thường/17 hiệu ứng/13 scope;
không cộng fixture custom vào báo cáo official. Commit chốt sau CI chỉ
tài liệu [skip ci]; evidence code thuộc `8336188`.

Lúc viết đã sửa kiểu literal format và kiểu union TypeScript; driver
hành trình ban đầu thiếu request chuyển End sang Draw nên assert lượt
không đúng, đã sửa driver để gửi bước thật; không sửa engine/luật.
Dừng sau U1c.1. Tiếp theo U1c.2 là UI/deck/trận normal-only opt-in và
ảnh đã verify; U1c.3 cần hợp đồng template/review riêng, U1d audit còn mở.
W1 Windows 11 desktop thực còn mở, windows11DesktopVerified=false.
Chưa đóng gói hoặc bàn giao beta.

U1c.1 kiểm qua API thư viện, engine và adapter, không phải browser/UI
custom gameplay. Bộ browser hiện có vẫn là regression game official và
editor U1b. Chain C1–C4 giữ phạm vi đã đóng; U1c/U1d/W1 còn mở.

Fixture `tools/fixtures/custom-normal-portable.json` chứa project Unicode
và đúng file hai deck/80 pin đã xuất trên Linux; cả Linux và Windows phải
khớp pool hash và export lại toàn nội dung đó, không tái sinh fixture trên
Windows để tự cho khớp. Fixture chỉ gồm quái thường tự tạo cho kiểm thử.
