# Black Myth: Wukong – Save Editor

Công cụ sửa file save offline cho Black Myth: Wukong, gồm hai bản dùng chung một phần lõi:

| File | Vai trò |
|---|---|
| [bmw-save-editor.html](../bmw-save-editor.html) | Bản giao diện (GUI): mở bằng Chrome/Edge, xem [Giao diện](#giao-diện-gui). |
| [bmw-save-editor.js](../bmw-save-editor.js) | Bản dòng lệnh (CLI): `node bmw-save-editor.js <lệnh>`. `--help` liệt kê mọi lệnh. |
| [bmw-save-core.js](../bmw-save-core.js) | Đọc/ghi định dạng save (giải mã, checksum, các trường). Ghi chú cấu trúc save nằm ở đầu file và cạnh từng hàm. |
| [bmw-item-catalog.js](../bmw-item-catalog.js) | Tên vật phẩm, đan tăng chỉ số, Căn Khí, Tinh Phách, Báu Vật. |
| [bmw-item-names.js](../bmw-item-names.js) | Tên chính thức Anh–Việt, tạo bởi [tools/build-item-names.js](../tools/build-item-names.js). |
| [bmw-names-zh.js](../bmw-names-zh.js) | Tên gốc tiếng Trung của vật phẩm, Báu Vật, Tinh Phách, nâng cấp Căn Khí, tạo bởi [tools/build-zh-names.js](../tools/build-zh-names.js). |
| [assets/bmw-editor-background.jpg](../assets/bmw-editor-background.jpg) | Ảnh nền của GUI. |
| [tools/build-standalone.js](../tools/build-standalone.js) | Gộp GUI, các file `.js` và ảnh nền thành một file `release/bmw-save-editor.html` để chia sẻ (ví dụ đăng Nexus Mods): `node tools/build-standalone.js`. |

Tên tiếng Việt lấy nguyên văn từ bản Việt hoá của Cánh Cụt Team (`CanhcutTeam_P.pak`), xem [reference/bmw-terms-en-vi.csv](../reference/bmw-terms-en-vi.csv). Cả tên nhóm và chỉ số cũng theo bản này, ví dụ Báu Vật (Curios), Đạo Hạnh (EXP), Điểm Linh Quang (Sparks), Thảo Dược (Ingredients), Đan Dược (Medicines), Nguyên Liệu Ngâm Rượu (Soaks), Vật Phẩm Quan Trọng (Key Items), Tỷ Lệ Hồi Phục Khí Lực (Stamina Recovery Rate).

## Giao diện (GUI)

Mở file save bằng nút chọn file (Chrome/Edge) để ghi đè trực tiếp; trình duyệt khác chỉ dùng được **Tải file đã sửa**.

**Ngôn ngữ:** nút **Tiếng Việt / English / 中文** ở góc trên đổi toàn bộ giao diện, kể cả khi đang sửa dở (các thay đổi chưa lưu được giữ nguyên). Lựa chọn được nhớ cho lần mở sau. Tiếng Việt theo bản Cánh Cụt; tiếng Anh theo chữ tiếng Anh gốc của game (Relics, Spirits, Curios, Sparks, Will…); tiếng Trung dùng tên gốc trong game (根器, 精魄, 珍玩, 道行, 灵光点, 灵蕴…). Tên gốc nằm trong các bảng dữ liệu của game (`b1/Content/00Main/PBTable/Runtime` và `…/NoneRuntime`, file `*.data`), không nằm trong file dịch: `zh-Hans/Game.locres` rỗng, còn `zh-Hans-CN` chỉ chứa các tên đổi riêng cho đại lục (như 黑脸鬼 → 黑脸卫), editor không dùng. Bốn bảng `ItemDesc`, `EquipDesc`, `SoulSkillDesc` (thư mục Runtime) và `FUStTalentDisplayDesc` (thư mục NoneRuntime) được xuất bằng FModel (**Export Raw Data**; hai bản cùng tên thì đổi tên bản đầu thành `ItemDesc-1.data`). Tạo lại: `node tools/build-zh-names.js --pb <PBTable/Runtime> --pb <PBTable/NoneRuntime>`. Bảng do cộng đồng trích ([heishenhua_jiebao/protodata](https://github.com/STDquantum/heishenhua_jiebao/tree/main/protodata)) dùng được làm dự phòng với `--json <thư mục>` cho bảng chưa xuất; khi đối chiếu, mọi tên trong bảng đó trùng khớp với bảng của game, chỉ thiếu 17 món của bản cập nhật mới.

**Ảnh nền:** ghép từ hai ảnh chính thức trên trang Steam của game: bên trái là một ảnh chụp trong game (quái cầm đao lửa), bên phải là ảnh nền trang Steam (Thiên Mệnh Nhân mặc giáp). Hai nhân vật nằm ở hai mép, phần giữa tối để khung editor không che mất. Ảnh thuộc Game Science, chỉ dùng làm nền cho editor chạy trên máy.

Các phần sửa được chia thành 6 tab:

| Tab | Nội dung |
|---|---|
| Nhân vật | Cấp Độ, Đạo Hạnh, Điểm Linh Quang, Linh Uẩn, ô tự cộng Linh Quang khi tăng cấp, mẹo lên cấp |
| Đan tăng chỉ số | Số viên đã dùng của từng loại đan |
| Căn Khí | Ô tick từng nâng cấp, nút **Mở toàn bộ** / **Tắt toàn bộ** |
| Tinh Phách | Ô chọn cấp từng Tinh Phách, nút nâng tất cả lên cấp 5 |
| Báu Vật | Ô **Số lượng**: số món muốn có (0–999), tăng để thêm bản sao, giảm hoặc đặt 0 để xoá; ô **Số ô Báu Vật** (tối đa 5) |
| Vật phẩm | Tìm theo tên/ID, lọc theo nhóm, sửa số lượng hoặc thêm món chưa có |

- Tab có thay đổi chưa lưu hiện dấu chấm cạnh tên.
- Nút **Lưu vào file**, **Tải file đã sửa**, **Hoàn tác** nằm dưới cùng và áp dụng cho thay đổi ở **mọi** tab cùng lúc.
- Chuyển tab bằng chuột hoặc phím mũi tên trái/phải, Home, End.

## An toàn

- **Thoát game hoàn toàn trước khi sửa.** Game đang chạy sẽ ghi đè save khi thoát. CLI tự từ chối ghi khi thấy tiến trình game.
- Mỗi lần ghi, CLI tạo bản sao `ArchiveSaveFile.N.sav.bak-<thời gian>` cạnh file save; GUI tải bản gốc về thư mục Downloads. Lỗi thì chép bản backup đè lại.
- File mới được đọc lại và kiểm tra (giá trị, checksum, các phần không sửa phải giữ nguyên) trước khi ghi; sai thì không ghi gì.
- File save mặc định: `…\BlackMythWukong\b1\Saved\SaveGames\<SteamID>\ArchiveSaveFile.1.sav`. Dùng `--file <đường dẫn>` để chọn file khác.

## Tính năng

Cột "Trong game" là kết quả đã thử trên save thật.

| Phần | CLI | GUI | Trong game |
|---|---|---|---|
| Cấp Độ, Đạo Hạnh (EXP) | `set-level <lv> [--add-spark]`, `set-exp <exp>` | Ô Cấp Độ, Đạo Hạnh | Đã kiểm tra |
| Điểm Linh Quang, Linh Uẩn | `set-spark`, `set-will` | Ô Điểm Linh Quang, Linh Uẩn | Đã kiểm tra |
| Vật phẩm: sửa số lượng | `items`, `set-item <id> <số>` | Tab Vật phẩm | Đã kiểm tra |
| Vật phẩm: thêm món chưa có | `set-item <id> <số>` | Dòng "chưa có" ở tab Vật phẩm | Đã kiểm tra |
| Đan tăng chỉ số | `pills`, `set-pill <id> <số>` | Tab Đan tăng chỉ số | Đã kiểm tra |
| Căn Khí: mở toàn bộ | `unlock-relics` | Nút **Mở toàn bộ** | Đã kiểm tra |
| Căn Khí: bật/tắt từng nâng cấp | `relics`, `set-relic <mã nút> on\|off` | Ô tick từng nâng cấp, nút **Tắt toàn bộ** | Đã kiểm tra |
| Tinh Phách: nâng cấp | `spirits`, `max-spirits`, `set-spirit <id> <cấp>` | Ô chọn cấp, nút **Nâng mọi Tinh Phách đã có lên cấp 5** | Đã kiểm tra |
| Tinh Phách: thêm con chưa có | `set-spirit <id> <cấp>` | Chọn cấp ở dòng "chưa có" | Đã kiểm tra |
| Báu Vật: đặt số lượng (thêm, bớt, xoá) | `curios`, `set-curio <id> <số>`, `add-curio <id>... \| all` | Tab Báu Vật, ô **Số lượng** | Đã kiểm tra |
| Báu Vật: tăng số ô trang bị | `set-curio-slots <n>` | Tab Báu Vật, ô **Số ô Báu Vật** | Đã kiểm tra |

### Đan tăng chỉ số

- Game không lưu chỉ số mà tính lại từ số viên đã dùng mỗi lần vào game, kể cả khi vượt mức luyện tối đa (ví dụ "11 / 9").
- Mức tăng mỗi viên đã được đo trong game, trừ loại tăng nhiều chỉ số cùng lúc (mã 1169) nên loại này không hiện con số.
- Chỉ sửa được loại đan đã dùng ít nhất một lần.

### Căn Khí (Lục Căn)

Mỗi Căn Khí có 3 nâng cấp; bình thường mỗi lượt chơi (NG, NG+1, NG+2) chỉ mở được 1, nên cần 3 lần phá đảo để đủ 18. Editor mở thẳng mà không cần chơi lại.

- Bật một nâng cấp ghi đúng những gì game tự ghi khi bạn nâng trong game (đã đối chiếu với một lần nâng thật).
- Tắt một nâng cấp là thao tác riêng của editor, game không có. Tắt không trả lại điểm.
- Điểm nâng cấp chưa dùng được giữ để dùng trong game; chỉ bị bỏ khi Căn Khí đó đã mở đủ 3/3.
- Căn Khí chưa nhặt thì chưa có trong save nên không sửa được.

### Tinh Phách

- Tên hiện theo dạng **Tên quái - Tên kỹ năng**, ví dụ *Vô Lượng Bức - Sương Đao* (mã 8022).
- Cấp nằm ngay trong mã: `mã = mã gốc + 100 × cấp`, cấp 0–5 (Sương Đao cấp 5 là 8522). `set-spirit` nhận mã ở cấp bất kỳ.
- Nâng cấp Tinh Phách đang trang bị thì ô trang bị đổi theo.
- Hạ cấp cũng được (cùng cách đổi mã), nhưng không xoá được Tinh Phách đã có.
- Trong game, nhặt trùng Tinh Phách đã có thì được đổi thành Linh Uẩn, nên mỗi loại chỉ có một con.

### Báu Vật

- Thêm được Báu Vật (mã 160xx) như thể vừa nhặt được, kể cả bản sao của món đã có. Mỗi bản là một món riêng với số thứ tự mới. CLI: lặp mã để thêm nhiều bản (`add-curio 16034 16034`); `add-curio all` chỉ thêm các món còn thiếu.
- Số ô trang bị Báu Vật được lưu thành danh sách ô trong phần trang bị của nhân vật, mỗi ô một mục (kể cả ô trống), không phải một con số. Game tự thêm ô theo tiến trình (ô thứ 4 có sau khi đánh Dần Hổ); giao diện game có nhãn tới 珍玩·五 nên editor cho tối đa 5 ô. Editor chỉ tăng số ô, ô mới để trống. Đã thử trong game: thêm ô thứ 5, đeo được Báu Vật vào ô đó, còn sau khi lưu và tải lại.
- Giảm số lượng: xoá bản đang không đeo trước, bản mới nhất trước. Nếu phải xoá bản đang đeo thì tháo khỏi ô trước (ô vẫn còn, để trống) rồi mới xoá bản ghi trong túi đồ. Đã thử trong game: đặt Xa Cừ Bội đang đeo về 0 (ô trống, hết tác dụng, đeo món khác vào ô đó được) và 103 Lôi Hỏa Ấn về 4; đúng sau khi lưu và tải lại.
- Đã thử trong game: thêm cả 10 món còn thiếu; thêm bản sao Lôi Hỏa Ấn lên 4 cái, đeo cả 4 cùng lúc được và Pháp Lực cộng dồn; tất cả còn sau khi lưu và tải lại.
- Áo giáp và gậy chưa hỗ trợ: gậy có thêm dữ liệu riêng, và nâng cấp trang bị trong game tạo ra món có mã khác.

### Vật phẩm

- Vật phẩm đã có bản ghi trong save, kể cả khi số lượng đang là 0, thì sửa được số lượng (đã thử: Vạn Tượng Viên Quang 0 → 1).
- Món chưa có bản ghi thêm được nếu thuộc 4 nhóm Nguyên Liệu, Thảo Dược, Hạt Giống, Nguyên Liệu Ngâm Rượu, tối đa 999. Khi quét save, mã của 4 nhóm này chỉ xuất hiện trong hành trang (Thảo Dược có thêm ở ô vườn, nhưng đó là phần thu hoạch). Lệnh `items` liệt kê các món còn thiếu thêm được. Đã thử trong game: Huệ Tính Lan ngâm rượu được, Hạt Giống Giao Lê gieo được, thêm 3 món ngâm rượu còn lại đều ổn.
- Nguyên Liệu Ngâm Rượu có nhiều cái thì game hiện mỗi cái thành một món riêng (đã thử 5 Huệ Tính Lan: ngâm, tháo và lưu lại bình thường). Ngâm nhiều cái cùng loại vào các ô khác nhau thì tác dụng cộng dồn (đã thử 3 cái).
- Đan Dược đã có thì sửa được số mang theo người, game không giới hạn số này (đặt 59 thì hiện 59/9 và dùng được hết); dâng hương vẫn nạp thêm từ kho như thường.

### Bộ đếm nhặt đồ

Save có hai bộ đếm game tăng mỗi khi nhặt đồ mới:

- **Trang bị:** số thứ tự của món cuối cùng. Mỗi món mang một số riêng, vì có thể có nhiều món cùng loại (ví dụ 3 cái Áo Cọ Vàng), và ô trang bị lưu theo số này để biết bạn đang đeo món nào.
- **Tinh Phách:** thứ tự thu thập của con cuối cùng.

Editor cấp số kế tiếp khi thêm đồ và tăng bộ đếm tương ứng. Mỗi lần lưu, nó cũng nâng bộ đếm nào đang thấp hơn số đang dùng. Việc này không đổi gì trên save do game ghi, chỉ sửa save bị lệch do bản editor cũ (thêm Tinh Phách mà không tăng bộ đếm).

## Giới hạn

- Đan Dược và Vật Phẩm Quan Trọng chưa có thì không thêm được, vì game còn ghi chúng ở chỗ khác (ô dùng nhanh, lịch sử luyện đan, nhiệm vụ). Công Thức chưa được thử nên cũng tạm chặn; công thức đã có chỉ cần 1 là đã học, không cần sửa.
- Phép, biến hoá, tiến trình chương, thành tựu, vườn trồng cây và số lượt chơi (NG) không có trong editor: hoặc đã đủ, hoặc là dữ liệu tiến trình dễ làm hỏng nhiệm vụ.
