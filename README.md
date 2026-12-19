# YGO Classic Duel

Game đấu bài hai người theo Goat Format Bắc Mỹ: cutoff 17/8/2005, banlist TCG tháng 4/2005.
**Windows 11 là nền tảng sản phẩm chính.** Cloud/Linux dùng phát triển và kiểm thử;
đã đạt Windows CI bằng Edge; chưa kiểm tra trực tiếp Windows 11 desktop. Chưa đóng gói hoặc bàn giao beta.

## Tiến độ hiện tại

Mặc định hiện dùng Seven review v6 cho hai họ Chain hữu hạn đã pin, tối đa tám link theo giới hạn pool/copy/ô. V5 được giữ riêng cho hồi quy lịch sử; các mốc v1–v5 bên dưới ghi kết quả tại thời điểm đó. Đã nghiệm thu Chain C1–C4 trong scope hữu hạn; bước tiếp theo là U1. Chưa kiểm Windows 11 desktop hoặc đóng gói/bàn giao beta. Xem [gate mặc định v6](docs/engine/default-bounded-counter.md).

Đã có bàn đấu hotseat hai người thay phiên cùng máy, catalog 112 loại và deck mẫu hợp lệ 40 lá; deck A/B tự xây vẫn được giữ.
Core hỗ trợ 95 quái thường; 17 hiệu ứng Pot of Greed, Fissure, Trap Hole, Hane-Hane, Man-Eater Bug,
Hinotama, Dian Keto the Cure Master, Smashing Ground, Hammer Shot, Tribute to The Doomed, Monster Reincarnation, Block Attack, Earthquake, Magician of Faith, Ookazi, Magic Jammer và Seven Tools được mở bằng hồ sơ review và kiểm thử trong scope giới hạn.

Đã nối [Trap Hole → Seven → Seven → Seven](docs/engine/trap-three-seven-live.md) vào gameplay qua review v5: ba phí thật, quái sống sót, cleanup Seven thứ nhất/thứ ba theo owner; vẫn chặn link thứ năm. Mốc ứng viên và review v1–v4 được giữ riêng. Thêm 236 ca live và sáu luồng UI; Linux local và [Windows/Ubuntu CI 41983918290](https://github.com/xuanthao260604-sys/idc/actions/runs/41983918290) đạt 3563/3563 test trong 59 file. Linux/Windows đạt 108/108 bước, 98 browser report, runtimeExceptions=0 trên source e2c3abd; giữ facts của 92 luồng cũ. Chưa kiểm thử trực tiếp Windows 11 desktop.

Đã thêm [audit Trap Hole bốn liên kết qua nhiều lượt](docs/engine/trap-four-interaction-audit.md): đổi người trả hai phí, hồi LP/bị phủ nhận hồi, cùng quái được đưa về tay rồi triệu hồi lại, Faith lấy lại Phép và các lệnh/cleanup cũ không đổi trạng thái mới. Thêm 40 ca cùng bốn hành trình UI; giữ nguyên engine, UI sản phẩm, review và dữ liệu bài.

Đã chốt audit trên source `ae2d567`: [Windows/Ubuntu CI 42198431280](https://github.com/xuanthao260604-sys/idc/actions/runs/42198431280) đều đạt **3603/3603 test trong 60 file**. Artifact Windows xác nhận **112/112 bước, 102/102 browser report**, Edge 156.0.4314.56, runtimeExceptions=0; 98 report cũ giữ facts khi bỏ phiên bản browser, capabilities giữ nguyên byte. Linux đạt cùng số bước/report theo mốc tiếp tục dự án; phiên chốt báo cáo không chạy lại Linux. Chi tiết và giới hạn bằng chứng tại tài liệu audit; chưa kiểm thử Windows 11 desktop, chưa đóng gói hoặc bàn giao beta.

Đã hoàn tất [hotseat nội bộ 20 lá](docs/milestones/hotseat-20.md) và [xây/lưu deck A/B](docs/beta/deck-builder.md) trong scope giới hạn.
Đã kiểm chứng [hai Phép thay đổi LP](docs/engine/life-point-spells.md) trên Linux và Windows CI; còn ca Windows 11 desktop chưa chạy.
Không coi việc cấu hình CI Windows hoặc chạy Linux là đã kiểm chứng Windows.

Đã mở [Normal Spell → Magic Jammer → Seven Tools](docs/engine/three-link-counter.md) với đúng 11 Phép gốc đã pin, review Seven v2 ban đầu và activation/priority/cost thật. Seven phủ nhận/phá Magic, giữ các phí đã trả; Phép gốc tiếp tục một lần rồi owner chọn thứ tự cleanup hai nguồn khi cần. Hai pattern Counter hai liên kết cũ vẫn giữ. Review v3 thêm đúng Trap Hole → Seven → Seven; pattern bốn liên kết mở riêng bằng review v4 bên dưới, chưa có Chain hỗn hợp tổng quát.
Đã bổ sung [audit tương tác qua nhiều lượt](docs/engine/three-link-interaction-audit.md): Faith lấy lại cùng Phép để kích hoạt mới, hai lần trả phí riêng, LP hồi rồi trả tiếp và sát thương kết thúc trận. Giữ nguyên engine/review/dữ liệu; thêm 18 ca và hai hành trình browser dài.
Đã mở [Trap Hole → Seven Tools → Seven Tools](docs/engine/seven-response.md) bằng review v3 và lệnh thật. Seven cuối phủ nhận/phá Seven đầu; Trap Hole tiếp tục phá quái một lần, không hoàn hai khoản LP. [Ledger chi phí](docs/engine/seven-lp-cost-ledger.md) nay được game gọi, kiểm riêng cùng người/hai người trả và cleanup đúng chủ sở hữu. Thêm 128 ca logic/adapter và sáu luồng browser; giữ nguyên review v1/v2 và dữ liệu nhập.
Đã bổ sung [audit tương tác Seven phản hồi Seven](docs/engine/seven-response-interaction-audit.md): lấy lại cùng quái và Phép qua nhiều lượt, đổi người trả phí, nhánh Magic Jammer phủ nhận hồi LP, quota/receipt/handle/cleanup cũ. Thêm 20 ca và bốn hành trình browser; không sửa engine, UI sản phẩm, review hoặc dữ liệu bài.
Mốc [resolver ứng viên](docs/engine/four-link-counter-candidate.md) có 243 ca thành phần và gate v3 được giữ để hồi quy lịch sử. Mốc đó chưa mở activation thứ tư; review v4 bên dưới nối phần xử lý vào game.
Đã [mở bốn activation thật](docs/engine/four-link-counter.md) bằng review v4 cho đúng Phép → Magic Jammer → Seven → Seven. Giữ phí cũ, bỏ qua hiệu ứng Phép bị phủ nhận, cleanup Magic/Seven cuối theo owner; thêm 400 ca live và bốn luồng UI. Các kết quả ứng viên cũ giữ riêng ở gate v3.
Đã bổ sung [audit bốn liên kết qua nhiều lượt](docs/engine/four-link-interaction-audit.md): Faith lấy lại cùng Phép bị phủ nhận để kích hoạt mới, hồi LP/trả phí mới, nhánh phủ nhận hồi khiến chuỗi sau còn ba hoặc hai link, và receipt/handle/cleanup cũ không làm đổi trạng thái mới. Thêm 36 ca và bốn luồng browser; giữ nguyên engine, UI sản phẩm, review và dữ liệu.
Mốc audit trước: Linux và Windows CI đều đạt 3130/3130 test trong 57 file, 102/102 bước và 92 browser report trên source dae6ad6 (Chrome 154.0.8037.57 / Edge 156.0.4314.56), runtimeExceptions=0. Gồm 36 ca audit nhiều lượt mới, 400 ca live bốn liên kết và các suite cũ; 243 ca ứng viên giữ riêng ở gate v3. [Bằng chứng và giới hạn](docs/engine/four-link-interaction-audit.md) ghi rõ từng report; chưa thử trực tiếp Windows 11 desktop.
Mốc ứng viên trước v5: đã chuẩn bị [Trap Hole → Seven → Seven → Seven](docs/engine/trap-three-seven-candidate.md) và ledger v2 cho ba khoản LP. Tại mốc đó pattern chưa mở trong game; review active là v4, ledger v1 giữ giới hạn hai khoản. Kiểm thử ứng viên tách riêng activation thật. Thêm 197 ca; Linux local và [Windows/Ubuntu CI 41964600663](https://github.com/xuanthao260604-sys/idc/actions/runs/41964600663) đạt 3327/3327 test trong 58 file. Linux và Windows đều đạt 102/102 bước, 92 browser report, runtimeExceptions=0 trên source 63d60a5; facts/capabilities cũ giữ nguyên. Chưa kiểm thử Windows 11 desktop.
Dữ liệu đã nhập 112 loại; catalog runtime 112 loại với 17 hiệu ứng trong 13 scope. Trạng thái nhập tách riêng review/runtime; historical text pending không tự được nâng thành verified.
Browser regression tính riêng: xây/lưu deck, 5 hiệu ứng, xem Mộ, tạo trận A/B/ngẫu nhiên, bỏ bài,
Pot với deck 0/1/2 lá, đầu hàng/hủy và tạo trận sau kết thúc, trận tự nhiên đầy đủ.
Kết quả tổng hợp và giới hạn tại tài liệu mốc; đây không phải game hoàn tất mọi luật Yu-Gi-Oh!.

Đã nhận bộ khung người dùng: [mặt sau chung](docs/beta/card-frames.md) được dùng cho bài úp của cả ba loại.
Đã ghép [ba khung mặt trước](docs/beta/card-fronts.md), hàng sao và chỉ số lấy từ dữ liệu; ảnh minh họa từng lá sẽ bổ sung sau.

Đã mở [Seven Tools of the Bandit](docs/engine/seven-tools.md) bằng review riêng: trả 1000 LP khi kích hoạt, cần LP > 1000, phản hồi Trap Hole trong Chain hai liên kết; phủ nhận activation Bẫy, giữ nguyên quái/Summon/quota. Review v2 thêm đúng Normal Spell → Magic Jammer → Seven Tools với 11 Phép gốc đã pin; [v3](docs/engine/seven-response.md) thêm đúng Trap Hole → Seven → Seven. [Dữ liệu nhập](docs/data/seven-tools.md) và [review thiết kế nguồn](docs/rules/seven-tools-review.md) giữ trạng thái lịch sử. Đã mở đúng pattern Counter-to-counter nêu trên; chưa có Chain hỗn hợp tổng quát.

Đã bổ sung [rà soát tương tác Seven Tools](docs/engine/seven-tools-interaction-audit.md): hồi LP rồi trả chi phí cho Chain mới, phủ nhận Phép hồi, Magic Jammer dùng độc lập ở 1 LP, Faith lấy lại Phép và sát thương thật ở lượt sau; giữ nguyên engine/review/phạm vi hiện có.

Đã có [review thiết kế Counter phản hồi Counter](docs/rules/counter-to-counter-review.md) cho Phép → Magic Jammer → Seven Tools và [kết luận về thứ tự cleanup](docs/rules/chain-cleanup-order-review.md): chủ sở hữu chọn thứ tự batch gửi đồng thời, giữ nguyên Mộ cũ. Quyết định dựa trên tổng hợp nguồn có ghi giới hạn tin cậy; pattern ba liên kết nay được mở qua review Seven v2; xem [mốc triển khai](docs/engine/three-link-counter.md).

Đã triển khai [bộ cleanup cuối Chain phía server](docs/engine/chain-cleanup-foundation.md) và [context/hộp chọn thứ tự cho Chain nhiều Trap Hole](docs/engine/trap-cleanup-order.md): hiệu ứng xử lý LIFO, nguồn giữ trên sân đến khi owner xác nhận thứ tự, Mộ cũ giữ nguyên. Có chuột/bàn phím, quyết định riêng theo ghế và chống retry. Luồng Phép và hai Counter cũ vẫn dùng cleanup một nguồn; resolver ba liên kết đã dùng cleanup hai nguồn; chưa có lưu trận qua restart.

Đã thêm [context Phép một liên kết tạm dừng](docs/engine/paused-spell-resolution.md) cho Fissure, Smashing Ground và Hammer Shot: pin nguồn/lựa chọn/board, tiếp tục đúng một lần, xóa context khi xử lý xong hoặc đầu hàng. Frame này giữ scope Phép đơn; parent Counter riêng nay được dùng cho pattern ba liên kết đã duyệt.

Đã nối [parent resolver Counter với Phép gốc](docs/engine/counter-root-resolution.md): dùng handler thật của 11 Phép, tiếp tục lựa chọn qua engine/adapter, giữ cost lịch sử và cleanup hai nguồn bằng cơ chế chọn thứ tự đã có. 387 ca ứng viên cũ giữ riêng với review v1. [Mốc kích hoạt thật](docs/engine/three-link-counter.md) thêm 395 ca và 10 browser mode cho activation/review/gate/discovery/preview.

Đã mở [Counter Trap Magic Jammer](docs/engine/magic-jammer.md): bỏ một lá làm cost, phủ nhận activation của Phép đang phản hồi, giữ cost gốc và bỏ qua hiệu ứng Phép; chỉ pattern hai liên kết đã duyệt. [Review thiết kế](docs/rules/magic-jammer-review.md) giữ nguồn và ranh giới.

Đã bổ sung [rà soát tương tác Magic Jammer](docs/engine/magic-jammer-interaction-audit.md): Faith lấy lại Phép bị phủ nhận để kích hoạt mới, trả chi phí mới, không hoàn cost cũ; bỏ quái FLIP làm cost không tự kích hoạt FLIP. Giữ nguyên engine, review và phạm vi hai liên kết.

Đã thêm [danh sách bài phản hồi trong hướng dẫn lượt](docs/beta/response-guide.md): hiện Trap Hole/Magic Jammer/Seven Tools đang hợp lệ của mình theo priority, phân biệt bản sao theo ô; mở lựa chọn rồi xác nhận, giữ kín bài úp đối thủ.

Đã nhập riêng [Magic Jammer](docs/data/magic-jammer.md), giữ Counter Trap và văn bản nguồn; chuẩn bị cho nhánh phản hồi/phủ nhận Phép. Review runtime và kiểm thử được ghi riêng ở mốc triển khai.

Đã bổ sung [rà soát tương tác Ookazi](docs/engine/ookazi-interaction-audit.md): bỏ làm chi phí không tự gây sát thương, Faith lấy lại đúng Mộ mình rồi dùng lại, kết hợp các Phép LP và bảo vệ handle/receipt.

Đã mở [hiệu ứng Ookazi](docs/engine/ookazi.md): 800 sát thương hiệu ứng cho đối thủ khi link xử lý, từ tay hoặc bài úp của mình; dùng review riêng. [Dữ liệu nguồn](docs/data/ookazi.md) và văn bản lịch sử pending giữ nguyên, không tự nâng trạng thái nhập.

Đã thêm [bảng hành động trong lượt của quái mình](docs/beta/monster-activity.md): ghi nhận triệu hồi/Set, đổi tư thế thủ công và tuyên bố tấn công từ engine; chỉ đọc cho quái trên sân của viewer, không thay quyền thao tác.

Đã thêm [phục hồi chuyển người chơi khi lỗi mạng](docs/beta/seat-recovery.md): thông báo ngay trong màn chọn A/B, khóa nút khi chờ và giữ bàn đấu che kín đến khi mở đúng góc nhìn; thử lại không gửi lệnh đấu.

Đã siết [bằng chứng kiểm thử trình duyệt](docs/platform/browser-evidence.md): exit 0 vẫn bị từ chối nếu thiếu/trùng report, sai nền tảng, thiếu phiên bản hoặc có lỗi runtime; đọc đủ UTF-8 và dòng cuối không newline.

Đã sửa [kiểm tra đầu vào trước khởi động](docs/platform/catalog-preflight.md): dùng chung danh sách 19 bundle/14 file review với bộ nạp, phát hiện sáu file bị bỏ sót và từ chối thư mục đặt nhầm chỗ file; không tự sửa dữ liệu.

Đã thêm [giữ đúng ghế khi đọc deck](docs/beta/deck-read-guard.md): mở/kiểm tra/tải deck từ chối tại server khi cookie đổi ghế ở cửa sổ khác; lỗi giữ nguyên nháp và lịch sử.

Đã sửa [báo cáo khả năng thực thi](docs/engine/capability-report.md): lấy phạm vi từ review đang hoạt động, ghi đủ 17 hiệu ứng/13 scope và giữ trạng thái nhập riêng.

Đã thêm [trạng thái dữ liệu và hoạt động của từng lá](docs/beta/card-support.md): tách đối chiếu dữ liệu, loại văn bản và khả năng đang mở; chỉ hiện cho lá đã biết danh tính.

Đã thêm [kiểm tra ghế khi gửi lệnh/đọc bàn đấu](docs/beta/seat-guard.md): cookie đổi ở cửa sổ khác không làm đầu hàng nhầm hoặc nhận tay bài ghế kia; chọn lại ghế để tiếp tục.

Đã thêm [bảo vệ tạo trận mới khi mất phản hồi](docs/beta/new-game-recovery.md): từ chối xác nhận từ trận/phiên bản/ghế cũ; kiểm tra chỉ đọc để tải lại bàn đấu hiện tại.

Đã thêm [bảng tổng kết trận](docs/beta/result-summary.md): kết quả, lý do, lượt cuối và số liệu công khai A/B; mở trận mới có xác nhận, Hủy giữ nguyên kết quả.

Đã sửa [lựa chọn các bản sao cùng tên](docs/beta/choice-identities.md): vị trí tay/Mộ và ô hiến tế rõ ràng, giữ đúng bản sao sau sắp xếp và gửi handle của lá đã chọn.

Đã thêm [điều khiển các hàng sân bằng bàn phím](docs/beta/field-keyboard.md): ←/→ và Home/End bỏ qua ô trống, Enter/Space chọn bài, giữ kín bài úp và xác nhận riêng cho quyết định.

Đã thêm [chọn lá trực tiếp trong quyết định bắt buộc](docs/beta/decision-cards.md): nhấn lá hợp lệ trên tay/sân để chọn nháp, đồng bộ radio/checkbox, giữ kín bài úp và vẫn cần xác nhận.

Đã thêm [lọc lịch sử công khai](docs/beta/activity-filters.md): theo lượt, ẩn Pass không có kết quả nhưng giữ Pass xử lý hiệu ứng; có nhãn phase và không đổi dữ liệu gốc.

Đã thêm [tìm và lọc bài trong Mộ](docs/beta/graveyard-filters.md): theo tên/nội dung và Quái/Phép/Bẫy, giữ thứ tự gốc và từng bản sao, chỉ đổi cách hiển thị.

Đã thêm [xem trước khi nhập file deck](docs/beta/deck-import-preview.md): đọc thay đổi trước khi Áp dụng; Hủy/Escape giữ nguyên nháp, nhập thành công vẫn cần Lưu deck.

Đã thêm [tải bản lưu vào bản nháp](docs/beta/deck-load-saved.md): lấy bản mới nhất sau xung đột, có Hoàn tác lấy lại bản sửa; tải lỗi giữ nguyên nháp và không tự lưu.

Đã thêm [bảng thay đổi bản nháp deck](docs/beta/deck-changes.md): số bản sao trước/sau theo baseline đã xác nhận, không bị bộ lọc catalog che mất; theo đúng undo/redo và xác nhận lưu.

Đã thêm [kiểm tra kết quả lưu deck](docs/beta/deck-save-check.md): xác nhận bản nháp đã được lưu khi mất phản hồi, giữ bản sửa nếu khác và không tự gửi lại lệnh lưu.

Đã thêm [bảo vệ bản nháp deck khi đóng](docs/beta/deck-draft-guard.md): Đóng/Escape hỏi trước khi bỏ thay đổi; hủy giữ bài và lịch sử, lưu lỗi vẫn bảo toàn bản sửa.

Đã thêm [điều khiển tay bài bằng bàn phím](docs/beta/hand-keyboard.md): ←/→ và Home/End để di chuyển, Enter/Space để chọn; giữ tiêu điểm sau khi đọc bài.

Đã thêm [sắp xếp tay bài](docs/beta/hand-sorting.md): theo thứ tự nhận, tên, loại hoặc cấp sao; giữ đúng bản sao đang chọn, chỉ đổi hiển thị.

Đã bổ sung [kiểm thử Faith bị đánh lật qua hotseat](docs/beta/faith-battle-hotseat.md): A/B có hoặc không có Phép trong Mộ, lựa chọn riêng và dùng Phép ở Main lượt sau.

Đã bổ sung [rà soát tương tác Magician of Faith](docs/engine/magician-faith-interaction-audit.md): Phép có chi phí, thời điểm dùng bài lấy lại, Earthquake và đưa Faith về tay để úp lại.

Đã thêm [Magician of Faith](docs/engine/magician-of-faith.md): FLIP chọn một Phép trong Mộ mình và lấy về tay khi xử lý; có thể dùng Phép lấy lại ở Main hợp lệ.

Đã thêm [hạn mức Normal Summon/Set](docs/beta/summon-quota.md) trên bàn đấu: lấy từ engine, không hoàn lượt khi quái bị phá và phân biệt Flip Summon.

Đã thêm [đọc lá nguồn/mục tiêu trong Chain](docs/beta/chain-card-previews.md): cửa sổ chỉ đọc, đóng/Escape xóa preview và giữ kín bài úp.

Đã thêm [bảng Chain đang xử lý](docs/beta/chain-view.md): số liên kết, lá nguồn, tốc độ và mục tiêu theo góc nhìn; sắp theo thứ tự xử lý.

Đã thêm [hiển thị đòn tấn công đang xử lý](docs/beta/battle-cues.md): đánh dấu quái tấn công/mục tiêu, mô tả trực tiếp và giữ kín bài úp theo góc nhìn.

Đã có [phím tắt sửa deck trên Windows](docs/beta/deck-history-shortcuts.md): Ctrl+Z, Ctrl+Y và Ctrl+Shift+Z; giữ thao tác văn bản gốc trong ô tìm kiếm.

Đã thêm [Hoàn tác/Làm lại bản nháp deck](docs/beta/deck-undo-redo.md): áp dụng cả nhập file và deck mẫu, lưu tối đa 50 bước trong lần mở hiện tại.

Đã sửa [mất vị trí bàn phím khi sửa deck](docs/beta/deck-keyboard-focus.md): thêm/bớt bằng Enter/Space giữ đúng lá, đạt giới hạn hoặc bỏ hàng có vị trí tiếp tục phù hợp.

Đã thêm [sắp xếp danh sách deck](docs/beta/deck-sorting.md): theo tên, cấp sao, ATK hoặc số bản sao; chỉ đổi cách hiển thị.

Đã thêm [thống kê và lọc bài trong deck](docs/beta/deck-overview.md): đếm Quái/Phép/Bẫy theo số bản sao, xem riêng bài đang dùng và kết hợp tìm kiếm.

Đã bổ sung [rà soát tương tác Earthquake](docs/engine/earthquake-interaction-audit.md): Phép phá quái, lựa chọn đồng DEF, chiến đấu và quyền đổi tư thế của hai người chơi.

Đã thêm [Earthquake](docs/engine/earthquake.md): chuyển đồng thời quái ngửa tấn công trên cả hai sân sang phòng thủ; không target, không lật bài úp.

Đã thêm [Block Attack](docs/engine/block-attack.md): chọn quái ngửa tấn công của đối thủ và chuyển phòng thủ khi hiệu ứng xử lý; không tiêu lượt đổi tư thế thủ công.

Đã có [xem trước quái hiến tế](docs/beta/tribute-previews.md), đếm số đã chọn và đọc lại nội dung trước khi xác nhận Normal Summon/Set.

Đã sửa [mất lựa chọn khi lỗi mạng](docs/beta/decision-retry.md); giữ nháp đúng quyết định và không xử lý bỏ bài hai lần khi mất phản hồi.

Đã có [đọc bài trong lựa chọn bắt buộc](docs/beta/decision-previews.md): xem nội dung mà không tự chọn bài hoặc gửi quyết định.

Đã có [xem trước chi phí và mục tiêu](docs/beta/choice-previews.md) trong hộp xác nhận, giữ kín bài úp của đối thủ.

Đã có [gợi ý lá có thao tác hợp lệ](docs/beta/actionable-cards.md), theo quyền thao tác do engine xác nhận và góc nhìn hiện tại.

Đã có [xuất/nhập file deck JSON](docs/beta/deck-files.md): nhập vào bản nháp, kiểm tra rồi lưu; file lỗi giữ nguyên deck cũ.

Đã có [tổng kết mốc 100](docs/milestones/catalog-100.md), nêu rõ khả năng hiện có và phần còn thiếu.

## Chạy và phát triển

Node 24.19.0; npm 11.9.0 trên cloud và 11.17.0 trên Windows CI là các phiên bản đã kiểm tra. Lệnh npm dùng chung Windows/Linux,
không yêu cầu Bash/WSL. Không cần secret/database. Cache ở .npm-cache trong checkout.

```sh
npm run environment:check
npm ci
npm run typecheck
npm test
npm run cards:check
npm run engine:capabilities
npm run engine:mixed-smoke
```

Bàn đấu nội bộ chạy bằng `npm run beta`, server chỉ nghe loopback. Trên máy chạy ứng dụng,
mở địa chỉ terminal in ra bằng trình duyệt. Không có preview cloud công khai.
Hướng dẫn: [bàn đấu](docs/beta/local-board.md), [Windows 11](docs/platform/windows11.md).
Người dùng chưa cần nhận beta hoặc tự kiểm thử ở thời điểm này.

## Phạm vi và dữ liệu

[Pipeline nhập](docs/data/pipeline.md) bảo vệ dữ liệu cũ khi nhập lại lỗi, giữ raw/evidence/overlay
riêng. Hiện có 19 bundle với 112 định nghĩa: 95 verified data và 17 pending rà soát văn bản lịch sử.
Các số implemented/tested/playable=0 trong snapshot nhập là metadata lần nhập;
runtime mở riêng 95 quái thường và 17 lá hiệu ứng qua review/kiểm thử trong scope giới hạn từ 19 bundle;
Magic Jammer và Seven Tools mở trong hai pattern hai liên kết và đúng Normal Spell → Magic Jammer → Seven Tools đã duyệt. Reimport Ookazi/Magic Jammer/Seven Tools lỗi giữ cả 19 bundle và deck A/B nguyên byte. `cards:import` nhập offline,
`cards:fetch` chỉ dùng khi chủ động refresh nguồn.

Xem [Phép](docs/engine/reviewed-spells.md), [FLIP](docs/engine/reviewed-flips.md),
[Trap Hole](docs/engine/reviewed-trap.md), [Block Attack](docs/engine/block-attack.md) và
[core vanilla](docs/engine/vanilla-core.md). Các tài liệu mốc cũ giữ số test/phạm vi tại
thời điểm viết, không thay báo cáo hiện hành.

[PlayerView](docs/engine/player-view.md) giữ kín tay/deck/bài úp đối thủ;
[adapter](docs/engine/command-adapter.md) dùng mã tạm, kiểm tra lệnh và chống xử lý trùng
trong bộ nhớ. Đã có xây/lưu deck riêng A/B. Chưa có online/auth, lưu trận, artwork chính thức hoặc custom editor.
Chưa có Chain hỗn hợp/negate/SEGOC/modifier/replacement tổng quát, Special/Fusion/Ritual Summon
hoặc mọi tương tác bài. Bài tự tạo giữ ở [kế hoạch mở rộng](docs/architecture/001-foundation.md).

`npm run validate:platform` chạy bộ kiểm chứng tổng hợp, ghi report JSON và log từng bước
vào artifacts/platform-validation/ (Git bỏ qua). Lỗi dừng ngay, phần còn lại ghi chưa chạy.
Mốc audit bốn liên kết trước đạt 102/102 bước, giữ artifact Windows; xem số test/source hiện hành ở phần tiến độ và tài liệu mốc. Report Linux chỉ xác nhận Linux.

## Kiểm thử giao diện

Các lệnh cần Edge/Chrome/Chromium đã cài; người chơi bình thường không cần automation.

```sh
npm run beta:browser-smoke
npm run beta:browser-deck-builder
npm run beta:browser-expanded
npm run beta:browser-expanded-duel
npm run beta:browser-setup
npm run beta:browser-discard
npm run beta:browser-deck-out
npm run beta:browser-concede
npm run beta:browser-duel
```

Xem [Windows browser checks](docs/platform/windows-browser-checks.md),
[trận tự nhiên](docs/beta/browser-natural-duel.md),
[quyền thao tác/lịch sử](docs/beta/turn-guide-and-activity.md),
[lựa chọn hợp lệ](docs/beta/available-actions.md),
[feedback công khai](docs/beta/public-resolution-feedback.md),
[tạo trận](docs/beta/new-game-setup.md), [bỏ bài](docs/beta/end-turn-discard.md),
[Pot/deck-out](docs/beta/pot-deck-out.md), [đầu hàng](docs/beta/concede-and-restart.md),
[xem Mộ](docs/beta/graveyard-viewer.md).

## Các mục sau

Lộ trình đề xuất hiện hành: [Chain → bộ tạo bài riêng → Windows 11](docs/engine/chain-beta-roadmap.md), gồm mốc beta, tiêu chí đóng Chain và khoảng ước lượng công sức. Đây là kế hoạch, không phải các capability đã triển khai hoặc lịch phát hành đã cam kết.

Đã hoàn tất C1 — [ma trận Chain beta](docs/engine/chain-beta-scope.md): phạm vi, các pattern giữ/mở thêm, ca từ chối, gate review và thứ tự C2a–C4. Active review vẫn v5; chưa mở Counter dài hơn hoặc Chain tổng quát. Sau Chain là bộ tạo bài riêng giới hạn và Windows 11 desktop.

Đã thêm C2a — [graph Counter và ledger phí ứng viên](docs/engine/bounded-counter-candidate.md): kiểm grammar/pin/nguồn/copy/ô, tối đa sáu receipt Seven và phân biệt history với current-board binding. 524 ca thành phần mới, không phải activation live; gate v5, dữ liệu và capability giữ nguyên. Mục kế tiếp là C2b: oracle LIFO và dispatcher/journal ứng viên.

Mốc kiểm chứng C2a: Linux local và [Windows/Ubuntu CI 42563079635](https://github.com/xuanthao260604-sys/idc/actions/runs/42563079635) đạt **4127 test/61 file** trên source `286a56b`. Artifact Windows đạt **112 bước/102 browser report**, Edge 156.0.4314.58, runtimeExceptions=0; 102 facts browser và capabilities giữ baseline. Chưa mở activation mới, chưa thử trực tiếp Windows 11 desktop.

Đã thêm [C2b dispatcher LIFO/journal ứng viên](docs/engine/bounded-counter-dispatcher.md): oracle độc lập, 11 plan Phép, root choice, cleanup owner và terminal/concede; 542 ca thành phần mới. Chưa nối vào gameplay hoặc mở gate mới. Mục kế tiếp là C2c: tích hợp phần dùng chung cho pattern cũ trong khi giữ v5.

Mốc kiểm chứng C2b: Linux local và [Windows/Ubuntu CI 42566580506](https://github.com/xuanthao260604-sys/idc/actions/runs/42566580506) đạt **4669 test/62 file** trên source `71ba7e2`. Artifact Windows đạt **112 bước/102 browser report**, Edge 156.0.4314.58, runtimeExceptions=0; 61 suite cũ giữ số ca, browser facts/capabilities giữ baseline C2a. Chưa mở activation mới hoặc kiểm thử Windows 11 desktop.

Đã tích hợp [C2c kernel LIFO dùng chung cho gameplay v5](docs/engine/reviewed-lifo-integration.md), giữ gate/frame/protocol/UI cũ. 142 baseline so toàn bộ state/raw events sau từng command, thêm 163 ca migration/guard; C3 vẫn chưa mở activation mới. Review scope C3a được chốt riêng bên dưới; gameplay vẫn ở v5.

Đã chốt C2c trên source `898b29c`: [Windows/Ubuntu CI 42590265485](https://github.com/xuanthao260604-sys/idc/actions/runs/42590265485) đạt **4832 test/63 file**; Windows đạt **112 bước/102 browser report**, runtimeExceptions=0. 62 suite cũ giữ số ca, browser facts/capabilities giữ baseline C2b. Đã xử lý timeout 5 giây bằng budget riêng 10 giây cho tám ca adapter dài, giữ mọi assertion; chi tiết run lỗi/run đạt trong báo cáo C2c. Chưa mở gate mới hoặc kiểm thử Windows 11 desktop.

Đã hoàn tất [xây/lưu deck](docs/beta/deck-builder.md); đã hoàn tất [mở rộng 20 → 30](docs/data/classic-30.md).
Online và trình tạo bài riêng là các mục chưa triển khai. Nhánh work đã được commit/push theo phép người dùng; chưa phát hành beta.

Đã bổ sung `npm run beta:startup-smoke` để kiểm tra lỗi cổng, cwd Unicode, HTTP/lệnh
và dừng/khởi động lại process. Xem [điểm dừng phần chuẩn bị Windows](docs/platform/beta-startup-check.md).

Xây deck lưu riêng cho A/B và dùng khi tạo trận mới; sửa deck không đổi trận đang chơi.
Deck được lưu local qua restart, còn trận đấu vẫn chỉ trong bộ nhớ.

Catalog runtime nạp 19 bundle đang hoạt động từ danh sách đầu vào chung; giữ nguyên định nghĩa/hồ sơ hiệu ứng cũ.

Đã chốt [C3a review phạm vi Counter hữu hạn](docs/rules/bounded-counter-review.md): 14 pin/14 nguồn/30 trích dẫn, hồ sơ thiết kế inactive; v5 vẫn được chọn, chưa có activation v6. Typecheck/build và 163 ca migration v5 đạt; không tính đây là test hiệu ứng scope mới. Mục tiếp theo là C3b nối gate/frame/activation/discovery/UI theo sáu nhóm kiểm tra trong review. C3/C4 chưa hoàn tất; sau Chain giữ mục tiêu bộ tạo bài riêng và Windows 11 thực.

Đã thêm [C3b.1 schema/preflight review v6](docs/engine/bounded-counter-review-gate.md): kiểm 14 dependency pin và binding, schema nhận đúng cặp v6 nhưng registry chủ động từ chối khi gameplay chưa triển khai. Manifest/gameplay vẫn v5; không coi preflight là test hiệu ứng hoặc quyền kích hoạt. Bước tiếp theo C3b.2 là live context/resolver; C3/C4 chưa hoàn tất.

Đã chốt C3b.1 trên code `47a7ce8`: [Windows/Ubuntu CI 43191173336](https://github.com/xuanthao260604-sys/idc/actions/runs/43191173336) đạt **4902 test/64 file**; Windows **112 bước/102 browser report**, runtimeExceptions=0. 63 suite cũ giữ số ca; browser facts/capabilities giữ baseline C2c. 70 ca mới kiểm gate/preflight, chưa phải hiệu ứng v6 live; registry vẫn chặn v6 và Windows 11 desktop chưa kiểm chứng.

Đã nối [C3b.2a checkpoint đầu vào resolver Counter](docs/engine/counter-resolution-entry.md) vào Pass thứ hai của gameplay v5: kiểm graph/chi phí/occurrence/clock và dùng lịch LIFO đã capture trước emission, giữ parent frame cũ. Chưa có paused frame/activation v6; bước tiếp theo C3b.2b là frame/resolver hữu hạn và resume/cleanup/terminal.

Đã chốt C3b.2a trên code `d40434a`: [Windows/Ubuntu CI 45183066151](https://github.com/xuanthao260604-sys/idc/actions/runs/45183066151) đạt **4932 test/65 file**; Windows **112 bước/102 browser report**, runtimeExceptions=0. 64 suite cũ giữ số ca; browser facts/capabilities giữ baseline C3b.1; 30 ca mới kiểm checkpoint v5. Chưa mở v6 hoặc kiểm Windows 11 desktop.

Đã thêm [C3b.2b.1 hợp đồng frame Counter staged](docs/engine/bounded-counter-frame.md): history phí/occurrence tách current binding, checkpoint root-choice/cleanup và release. 528 ca fixture mô hình, chưa phải activation/resolver v6; chưa gắn frame vào DuelState. Mục tiếp theo C3b.2b.2 nối parent resolver và clock commit; gate/manifest vẫn v5.

Đã chốt C3b.2b.1 trên code `3e716ba`: [Windows/Ubuntu CI 45193878890](https://github.com/xuanthao260604-sys/idc/actions/runs/45193878890) đạt **5460 test/66 file**; Windows **112 bước/102 browser report**, runtimeExceptions=0. 65 suite cũ giữ số ca, browser facts/capabilities giữ baseline C3b.2a. 528 ca mới kiểm frame staged trên fixture mô hình; chưa nối parent resolver/live frame hoặc mở v6.

Đã nối [C3b.2b.2 parent resolver staged](docs/engine/staged-bounded-parent.md) với handler/EngineEvent hiện có, clock commit một lần, root/owner resume, cleanup và terminal. 689 ca entry mô hình; chưa phải activation v6, chưa lưu sidecar vào DuelState hoặc nối HTTP/UI. Mục tiếp theo C3b.3 là wiring server/gate/activation/discovery/projection; registry/manifest vẫn v5.

Đã chốt C3b.2b.2 trên code `096a23e`: [Windows/Ubuntu CI 45255332294](https://github.com/xuanthao260604-sys/idc/actions/runs/45255332294) đạt **6149 test/67 file**; Windows **112 bước/102 browser report**, runtimeExceptions=0. 66 suite cũ giữ số ca, browser facts/capabilities giữ baseline C3b.2b.1. 689 ca mới kiểm parent staged bằng handler/event thật sau entry mô hình; chưa phải activation/HTTP/UI v6 và Windows 11 desktop chưa kiểm chứng.

Đã nối [C3b.3a backend Counter explicit opt-in](docs/engine/bounded-live-backend.md): registry v6 kiểm đủ dependency, frame server và lệnh activation/Pass/answer, discovery/projection qua adapter. Default manifest/review vẫn v5; chưa có browser/UI scope mới. Mục tiếp theo C3b.3b kiểm HTTP/UI/browser và review hoạt động trước khi bật mặc định, rồi C4 audit nhiều lượt. Chưa đóng Chain/beta; giữ bộ tạo bài riêng và Windows 11 desktop thực sau Chain.

Đã chốt C3b.3a trên code `813a487`: [Windows/Ubuntu CI 45271655505](https://github.com/xuanthao260604-sys/idc/actions/runs/45271655505) đạt **6819 test/69 file**; Windows **112 bước/102 browser report**, runtimeExceptions=0. 670 ca mới kiểm backend/adapter explicit v6; 67 suite cũ giữ số ca, browser v5 facts/capabilities giữ baseline. Default review/manifest vẫn v5; chưa kiểm HTTP/browser v6 hoặc Windows 11 desktop.

Đã thêm [C3b.3b.1 HTTP/UI/browser v6 explicit opt-in](docs/engine/bounded-live-http-ui.md): catalog mô tả đúng scope Seven, bảy ca HTTP và sáu journey UI cho hai ghế, chuỗi tám link/root choice/preview/cleanup/retry. Default review/manifest vẫn v5; còn ma trận HTTP/UI và active review ở C3b.3b.2 rồi C4 audit nhiều lượt. Chưa đóng Chain hoặc bàn giao beta.

Đã chốt C3b.3b.1 trên code `f24d2e0`: [Windows/Ubuntu CI 45276011271](https://github.com/xuanthao260604-sys/idc/actions/runs/45276011271) đạt **6826 test/70 file**; Windows **118 bước/108 browser report**, runtimeExceptions=0. Giữ 69 suite và 102 browser facts cũ, thêm bảy ca HTTP/sáu mode UI explicit v6; sáu facts mới Windows khớp Linux. Default review/manifest vẫn v5; C3b.3b.2 và C4 còn mở, chưa kiểm Windows 11 desktop.

Đã thêm [C3b.3b.2a biên HTTP/UI v6](docs/engine/bounded-boundary-http-ui.md): 66 ca HTTP và tám mode browser cho LP biên sau nhiều phí, tay/Set, Main1/Main2, deck-out, sát thương terminal và 11 Phép gốc. Default review/manifest vẫn v5; tiếp theo là gate review/default với baseline legacy có phiên bản, rồi C4 nhiều lượt. Chưa đóng Chain/beta hoặc kiểm Windows 11 desktop.

Đã chốt C3b.3b.2a trên code `dc5452b`: [Windows/Ubuntu CI 45288045142](https://github.com/xuanthao260604-sys/idc/actions/runs/45288045142) đạt **6892 test/71 file**; Windows **126 bước/116 browser report**, runtimeExceptions=0. Giữ 70 suite và 108 browser facts cũ, thêm 66 ca HTTP/tám mode biên; tám facts mới Windows khớp Linux. Default review/manifest vẫn v5; gate review/default và C4 còn mở, chưa kiểm Windows 11 desktop.

Đã nối [C3b.3b.2b review/default v6](docs/engine/default-bounded-counter.md): review mới kế thừa nguyên evidence C3a, loader mặc định fail closed và legacy v5 rõ phiên bản, không tái sinh golden. Thêm kiểm profile/deck/server và hai browser journey default. C4 nhiều lượt là bước tiếp theo; Windows 11 thực và bộ tạo bài riêng giữ thứ tự sau Chain.

Đã chốt default v6 trên code `f553737`: [Windows/Ubuntu CI 45337089591](https://github.com/xuanthao260604-sys/idc/actions/runs/45337089591) đạt **6914 test/72 file**; Windows **128 bước/118 browser report**, runtimeExceptions=0. Legacy v5/142 golden giữ riêng; 116 facts gameplay cũ giữ, sáu flag default cập nhật và hai browser default mới khớp Linux. Chưa đóng Chain: C4 audit nhiều lượt là bước tiếp theo; chưa kiểm Windows 11 desktop hoặc bàn giao beta.

Đã thêm [C4a audit default v6 qua lượt 3–5](docs/engine/default-chain-multiturn-audit.md): Chain `[8,2,3]`, sáu phí, Set thật/biên cùng lượt, Faith lấy lại Phép, cùng quái trở về tay rồi triệu hồi lại, context/handle/receipt cũ và sát thương kết thúc trận. Tám test engine+adapter, hai journey UI; fixture chỉ ở đầu, chưa phải trận new-game tự nhiên. C4 còn mở, chưa đóng Chain/beta.

Đã chốt C4a trên code `691a2bf`: [Windows/Ubuntu CI 45347734575](https://github.com/xuanthao260604-sys/idc/actions/runs/45347734575) đạt **6922 test/73 file**; Windows **130 bước/120 browser report**, runtimeExceptions=0. Hai journey audit mới Windows khớp Linux, giữ 72 suite/118 browser facts cũ và capability default v6. C4 còn mở: đây là hành trình sau fixture lượt 3, chưa phải trận new-game tự nhiên hoặc đóng Chain; chưa kiểm Windows 11 desktop/bàn giao beta.

Đã thêm [C4b new-game seeded và concede/reset](docs/engine/natural-newgame-chain-audit.md): state nguyên vẹn từ createDuel, deck/seed đầu vào cố định, LP 8000 và board trống; mọi Set/Draw/Chain sau đó qua lệnh thật. Mười test và hai journey UI kiểm Chain tám link, same-turn Set, private cleanup, import lỗi, đầu hàng và trận mới không nhận request cũ. C4 còn mở; không gọi đây là mẫu ngẫu nhiên bất kỳ hoặc đã đóng Chain/beta.

Đã chốt C4b trên code `a9a3aea`: [Windows/Ubuntu CI 45353563068](https://github.com/xuanthao260604-sys/idc/actions/runs/45353563068) đạt **6932 test/74 file**; Windows **132 bước/122 browser report**, runtimeExceptions=0. Hai journey new-game seeded Windows khớp Linux, giữ 73 suite/120 browser facts cũ và capability default v6. C4/Chain còn mở; sau đó bộ tạo bài riêng và Windows 11 desktop, chưa đóng gói/bàn giao beta.

Đã thêm [C4c new-game Pot/Magic/Seven](docs/engine/natural-spell-chain-audit.md): input deck/seed cố định, createDuel nguyên vẹn, Set/Draw thật; Chain `[7,3]` hoặc `[8,2]`, Faith lấy cùng Pot và hai phí Magic riêng. Mười sáu trace engine/adapter và hai journey UI kiểm parity/resume/cleanup/receipt; C4 còn root khác và checklist cuối, chưa đóng Chain/beta.

Đã chốt C4c trên code `b80c730`: [Windows/Ubuntu CI 45361921064](https://github.com/xuanthao260604-sys/idc/actions/runs/45361921064) đạt **6948 test/75 file**; Windows **134 bước/124 browser report**, runtimeExceptions=0. Hai journey Pot/Magic/Seven Windows khớp Linux, giữ 74 suite/122 browser facts cũ và capability default v6. C4 còn root lựa chọn/chi phí riêng và checklist cuối; chưa đóng Chain/beta hoặc kiểm Windows 11 desktop.

Đã thêm [C4d new-game choice/cost](docs/engine/natural-choice-cost-audit.md): Fissure đồng hạng tạm dừng/resume và Tribute trả discard/target, Chain `[7,3]` qua lượt 1–9; Faith lấy cùng root, nguồn/cost rút và Set thật. 16 trace engine/adapter, hai journey UI; tiếp theo C4e đối chiếu bảy điều kiện và kiểm chứng đầy đủ Linux/Windows cùng source chốt. Chưa đóng Chain/beta.

Đã chốt C4d trên code `3650a2d`: [Windows/Ubuntu CI 45380797380](https://github.com/xuanthao260604-sys/idc/actions/runs/45380797380) đạt **6964 test/76 file**; Windows **136 bước/126 browser report**, runtimeExceptions=0. Hai journey Fissure/Tribute Windows khớp Linux, giữ 75 suite/124 browser facts cũ và capability default v6. C4e còn bảng đối chiếu bảy điều kiện và bộ Linux tổng hợp cùng source; chưa đóng Chain/beta hoặc kiểm Windows 11 desktop.

Đã chốt [C4e — nghiệm thu Chain C1–C4](docs/engine/chain-beta-closure.md) ngày 25/11/2026 trên code `3650a2d`: Linux local đầy đủ và [Windows CI 45380797380](https://github.com/xuanthao260604-sys/idc/actions/runs/45380797380) cùng đạt **6964 test/76 file, 136 bước/126 browser report**, runtimeExceptions=0. Đủ bảy điều kiện roadmap; 126 bộ facts khớp khi tách platform/browser, dữ liệu/review/ảnh/deck giữ nguyên. Đóng riêng phần Chain hữu hạn; tiếp theo U1 bộ tạo bài riêng rồi Windows 11 desktop thực, chưa đóng gói/bàn giao beta.

Đã bắt đầu [U1a — dự án bài riêng](docs/editor/custom-card-project.md): thư viện bản nháp quái thường `custom:UUID`, revision, nhập/xuất JSON và lưu độc lập có bảo vệ xung đột/file lỗi. Chưa có UI editor, byte ảnh hoặc gameplay custom; catalog/deck/review/khung cũ giữ nguyên. U1b tiếp theo là editor quái thường và ảnh; W1 Windows 11 vẫn ở sau U1, chưa đóng gói/bàn giao beta.

Đã chốt U1a trên code `7c3fd60`: [Windows/Ubuntu CI 45779409222](https://github.com/xuanthao260604-sys/idc/actions/runs/45779409222) đạt **7007 test/77 file**, gồm 43 ca authoring/storage mới; Windows giữ **136 bước/126 browser report** game cũ, runtimeExceptions=0, capability và 126 browser facts giữ nguyên. U1a chưa có UI/ảnh byte/gameplay custom; tiếp theo U1b editor quái thường/ảnh, sau U1 là Windows 11 desktop thực. Chưa đóng gói/bàn giao beta.

Đã thêm [U1b — editor quái thường/ảnh](docs/editor/custom-card-editor.md), chạy riêng bằng `npm run editor`: CRUD bản nháp, preview với frame/back cũ, decode/normalize ảnh thật, lưu/restart và nhập/xuất bundle có PNG. Không tự lưu hoặc sửa catalog/deck official; UI xử lý cancel, lỗi/xung đột và kiểm tra save mất phản hồi. Custom gameplay còn ở U1c, chưa đóng gói/bàn giao beta.

Đã chốt U1b trên code `d56c7ab`: [Windows/Ubuntu CI 48933785768](https://github.com/xuanthao260604-sys/idc/actions/runs/48933785768) đạt **7032 test/78 file**, gồm 25 ca ảnh/editor HTTP mới và 43 ca U1a giữ nguyên. Windows **138 bước/127 browser report**, 126 browser facts game cũ/capability giữ nguyên; một journey editor mới khớp Linux ở desktop/mobile, runtimeExceptions=0. Chạy `npm run editor`; custom gameplay còn ở U1c, W1 Windows 11 desktop chưa kiểm, chưa đóng gói/bàn giao beta.

Bắt đầu [U1c.1 — pool normal-only/deck custom có pin](docs/editor/custom-normal-pool.md): thư viện opt-in dùng engine/adapter hiện có, format riêng, snapshot/revision/hash và file `custom-decks.json` tách deck official. Chưa nối UI custom gameplay hoặc mở template hiệu ứng; U1c.2/U1c.3, U1d và Windows 11 desktop còn mở.

Đã chốt U1c.1 trên code `8336188`: [Windows/Ubuntu CI 48939377841](https://github.com/xuanthao260604-sys/idc/actions/runs/48939377841) đạt **7077 test/79 file**, gồm 45 ca pool/deck/engine/adapter custom mới; Windows giữ **138 bước/127 browser report**, toàn bộ 127 bộ facts/capability giữ nguyên so U1b. Đây là thư viện normal-only, chưa UI custom gameplay hoặc mẫu hiệu ứng; tiếp theo U1c.2, sau U1 vẫn Windows 11 desktop thực, chưa đóng gói/bàn giao beta.

Đã thêm [U1c.2 — phòng và bàn đấu custom](docs/editor/custom-play.md), chạy riêng bằng `npm run custom` sau khi lưu project bằng editor. Chọn snapshot, xây/lưu/nhập/xuất hai deck có pin, ảnh đã verify và chơi quái thường qua UI hotseat hiện có. Deck official/data/review/frame/back giữ nguyên; chưa có template hiệu ứng custom, chưa đóng gói/bàn giao beta.

Đã chốt U1c.2 trên code `94b1f9a`: [Windows/Ubuntu CI 48971840005](https://github.com/xuanthao260604-sys/idc/actions/runs/48971840005) đạt **7088 test/80 file**, gồm 11 ca HTTP mới; Windows **140 bước/128 browser report**, 127 bộ facts/capability cũ giữ nguyên, một journey custom mới khớp Linux (1440/390 px, runtimeExceptions=0). Chạy `npm run custom` sau editor để chơi quái thường riêng; U1c.3 template/review, U1d và Windows 11 desktop thực còn mở. Chưa đóng gói/bàn giao beta.

Đã chốt [U1c.3a — thiết kế template custom](docs/editor/custom-template-design.md): ba mẫu cố định rút 2/gây 800/hồi 1000, schema v2 bằng fork giữ v1, policy/binding pin riêng và profile một link không kế thừa Counter official. Chỉ thiết kế, chưa bật hiệu ứng custom. Tiếp theo U1c.3b backend/gate và U1c.3c UI/kiểm chứng, dự kiến còn 1–2 ngày công; U1d và Windows 11 desktop thực vẫn ở sau. Không đóng gói/bàn giao beta.

Đã thêm [U1c.3b — backend template v2](docs/editor/custom-template-backend.md): schema/store và fork riêng, catalogue ba mẫu cố định, compiler/binding/pin, deck v2 và API chuẩn bị/tạo trận qua engine hiện có. Backend programmatic chưa nối UI/CLI; editor/phòng custom hiện tại vẫn normal-only. Không sửa v1, engine, dữ liệu/review hoặc ảnh; tiếp theo U1c.3c rồi U1d/Windows 11 desktop, chưa đóng gói/bàn giao beta.

Đã chốt U1c.3b trên code `488abb1`: [Windows/Ubuntu CI 48987032569](https://github.com/xuanthao260604-sys/idc/actions/runs/48987032569) đạt **7168 test/82 file**, gồm 80 ca v2/policy/binding/engine/HTTP mới; Windows giữ **140 bước/128 browser report**, 128 bộ facts/capability cũ giữ nguyên. Fixture project/deck/binding Linux → Windows khớp; backend ba mẫu chưa nối UI/CLI. Tiếp theo U1c.3c, U1d và Windows 11 desktop thực; chưa đóng gói/bàn giao beta.

Đã chốt [U1c.3c — xưởng ba mẫu Phép](docs/editor/custom-template-workshop.md) trên source `c7dee68`: `npm run templates` mở editor/fork v2, preview hiệu ứng/ảnh thật, deck pin riêng và bàn đấu cho rút 2/gây 800/hồi 1000. [CI 49008067191](https://github.com/xuanthao260604-sys/idc/actions/runs/49008067191) Windows/Ubuntu đạt **7173 test/83 file**; Linux/Windows đạt **142 bước/129 browser report**, cả A/B dùng đủ ba mẫu qua ít nhất ba lượt tự nhiên. Giữ 128 facts browser/capability cũ và dữ liệu/review/ảnh/deck; U1c.3 đóng trong phạm vi này. Tiếp theo U1d audit toàn U1, rồi Windows 11 desktop thực; chưa đóng gói/bàn giao beta.

Đã chốt [U1d.1 — phiên ghế hai app custom](docs/editor/custom-session-audit.md) trên source `55247cf`: template dùng `ygo_template`, normal custom giữ `ygo_custom`; hai tab cùng browser giữ ghế/trận riêng khi đổi ghế hoặc restart template. [CI 49014098279](https://github.com/xuanthao260604-sys/idc/actions/runs/49014098279) Windows/Ubuntu đạt **7177 test/84 file**; Linux/Windows đạt **143 bước/130 browser report**, giữ 129 facts/capability cũ. U1d tổng thể còn mở; tiếp theo audit editor/lobby, writer ngoài phiên và import/restart v1/v2. Chưa kiểm Windows 11 desktop, chưa đóng gói/bàn giao beta.

Đã chốt [U1d.2 — audit editor/lobby và kết thúc U1](docs/editor/custom-authoring-audit.md) trên source `e1ae3ab`: sửa mất phần nháp mới hơn khi editor v1 kiểm lần lưu bị mất phản hồi; kiểm writer ngoài phiên, import/export/hủy và restart project/deck v1/v2. [CI 49819707070](https://github.com/xuanthao260604-sys/idc/actions/runs/49819707070) Windows/Ubuntu đạt **7177 test/84 file**; Linux/Windows **144 bước/131 browser report**, giữ 130 facts/capability cũ và hash dữ liệu/review/ảnh/store/unit test cũ. U1d/U1 đóng trong phạm vi quái thường, ảnh tĩnh và ba mẫu Phép cố định. Tiếp theo W1 Windows 11 desktop thực rồi B1 báo cáo; U2 thay nội dung riêng ở sau, chưa đóng gói/bàn giao beta.

Đã chuẩn bị [W1.1 — workspace VS Code và dữ liệu thử Windows 11](docs/platform/windows-desktop-kit.md): `npm run desktop:prepare` tạo phiên mới trong artifacts, fixture project/deck/ảnh riêng, 4 task CLI và observations.json với **14 ca desktop chưa chạy**. Source `b9c7346`, [CI 50429252842](https://github.com/xuanthao260604-sys/idc/actions/runs/50429252842) Ubuntu/Windows **7181 test/85 file**; Windows **144 bước/131 report**, giữ facts/capability cũ. Local chỉ kiểm công cụ và 4 CLI trên Linux. W1 desktop vẫn chưa hoàn tất; không truy cập ổ Windows cá nhân, chưa đóng gói/bàn giao beta.
