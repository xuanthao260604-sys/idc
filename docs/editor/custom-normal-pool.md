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

Đang chốt kiểm thử và CI/artifact đúng source; chưa nghiệm thu U1c.1.

U1c.1 kiểm qua API thư viện, engine và adapter, không phải browser/UI
custom gameplay. Bộ browser hiện có vẫn là regression game official và
editor U1b. Chain C1–C4 giữ phạm vi đã đóng; U1c/U1d/W1 còn mở.

Fixture `tools/fixtures/custom-normal-portable.json` chứa project Unicode
và đúng file hai deck/80 pin đã xuất trên Linux; cả Linux và Windows phải
khớp pool hash và export lại toàn nội dung đó, không tái sinh fixture trên
Windows để tự cho khớp. Fixture chỉ gồm quái thường tự tạo cho kiểm thử.
