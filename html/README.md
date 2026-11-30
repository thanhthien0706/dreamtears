# Dream Tears – bản HTML/CSS tĩnh

Bản sao tĩnh của 25 trang trên dreamtears.com.vn (WordPress + theme Megastore + WPBakery + WooCommerce).
Không cần build, không dùng thư viện ngoài. Mọi ảnh, font, CSS đều nằm trong `assets/`.

## Cấu trúc

```
index.html                         Trang chủ
gioi-thieu.html                    Giới thiệu
san-pham.html                      Danh mục Sản phẩm
san-pham-ao.html                   Danh mục Sản phẩm áo
san-pham-quan.html                 Danh mục Sản phẩm quần
tin-tuc.html                       Danh mục Tin tức
lien-he.html                       Liên hệ
Chi tiết sản phẩm (12):
  áo:   ao-thun-give-me-dream-tears, ao-thun-text-dream-tears, ao-thun-the-bkid-dream-tears,
        ao-thun-ngua-dream-tears, ao-take-me-dream-tears, ao-choice-dream-tears, ao-dream-tears
  quần: quan-short-logo-dream-tears, quan-short-loang-mau-dream-tears, quan-short-hoa-tiet-dream-tears,
        quan-dai-camo-dream-tears, quan-kaki-dream-tears
Bài viết (4 – toàn bộ bài trên site):
  xu-huong-ao-thun-oversize-duoc-gioi-tre-yeu-thich-nam-2026
  xu-huong-ao-thun-basic-nam-nu-dan-dau-phong-cach-thoi-trang-hien-dai
  bi-quyet-phoi-do-voi-ao-thun-basic-nam-nu-chuan-phong-cach
  huong-dan-chon-ao-thun-basic-phu-hop-voi-tung-dang-nguoi
gio-hang.html                      Giỏ hàng (nội dung do cart.js dựng)
thanh-toan.html                    Thanh toán + trang "Đã nhận được đơn hàng"
404.html                           Trang lỗi (dùng đường dẫn tuyệt đối /assets/..., chỉ chạy qua server)
favicon.ico

assets/css/          CSS gốc của theme/plugin, giữ nguyên thứ tự nạp
assets/css/inline-*.css       các khối <style> inline giống nhau trên mọi trang
assets/css/sv-add-footer.css  CSS header/footer mà theme chèn bằng JS
assets/css/pages/<slug>.css   CSS riêng từng trang (vc_custom_..., lưới sản phẩm)
assets/css/main.css  phần ghi đè cho bản tĩnh (nạp cuối cùng)
assets/js/main.js    JS thuần thay cho jQuery + plugin của theme
assets/js/cart.js    giỏ hàng + thanh toán (thay WooCommerce)
assets/js/catalog.js danh mục sản phẩm cho giỏ hàng: id → tên, giá, ảnh, trang (sinh tự động)
assets/js/vn-address.js  63 tỉnh/thành + quận/huyện (lấy từ plugin woo-viet của site gốc), chỉ nạp ở trang thanh toán
assets/images/       ảnh (tên file không dấu, chữ thường)
assets/fonts/        Font Awesome, Arial, Inter, Barlow Condensed, Oswald, Open Sans, Roboto Condensed
vercel.json          {"cleanUrls": true, "trailingSlash": false}
.vercelignore        bỏ dev-server.js, README.md khi deploy
dev-server.js        server xem thử, mô phỏng Vercel
```

## Chạy local

- Mở thẳng `index.html` trong trình duyệt (link giữa các trang dùng `slug.html` tương đối nên vẫn chạy với `file://`), hoặc
- `node dev-server.js` rồi mở http://localhost:3000 (cổng khác: `node dev-server.js 8080`).
  Server mô phỏng Vercel: `/slug` → 200; `/slug/`, `/slug.html`, `/index.html` → 308 về URL sạch; URL không tồn tại → 404 với `404.html`.

## Deploy lên Vercel

1. Import repo vào Vercel.
2. **Root Directory** = thư mục `html`, **Framework Preset** = Other, **Build Command** để trống, **Output Directory** để trống.
3. Deploy. Nhờ `cleanUrls`, các trang có URL dạng `/gioi-thieu`, `/san-pham-ao`…

## JS thay cho theme (`assets/js/main.js`)

- Kéo giãn các hàng WPBakery `data-vc-full-width` (cùng công thức với js_composer).
- Header dính (`.fix-menu-header` khi cuộn), nút lên đầu trang (hiện/ẩn mờ dần).
- Menu mobile (nút ☰ hoặc chữ MENU), đóng bằng Esc / bấm ra ngoài.
- Ô tìm kiếm (giữ kiểu xoá chữ "Tìm kiếm..." khi focus).
- Gallery sản phẩm: carousel ảnh nhỏ (3 ảnh desktop, 2 ảnh mobile, nút trước/sau, vuốt), bấm ảnh nhỏ đổi ảnh lớn, bấm ảnh lớn mở lightbox.
- Lightbox cho thư viện ảnh trang chủ (phím ←/→, Esc, vuốt trên mobile).
- Tab Mô tả / Đánh giá / Tags, nút +/- số lượng.
- Thông báo "Đã thêm vào giỏ hàng" (dùng lại popup `.alert-add-to-card` của theme).

## Giỏ hàng & thanh toán (`assets/js/cart.js`)

- Giỏ hàng lưu trong `localStorage` của trình duyệt (key `dt_cart_v1`), dùng chung cho mọi trang.
- "Thêm vào giỏ hàng" (trang sản phẩm, lấy theo số lượng đang chọn) và "Mua hàng" (thẻ sản phẩm ở trang danh mục):
  thêm vào giỏ, hiện popup, ở lại trang. "Mua hàng ngay": thêm vào giỏ rồi chuyển sang `gio-hang.html` kèm thông báo.
- Header: tổng tiền, mini-cart khi rê chuột (xoá được từng sản phẩm, nút Thanh toán), số lượng ở nút giỏ nổi.
- Trang giỏ hàng: +/- số lượng rồi "Cập nhật giỏ hàng" (số lượng 0 = xoá), xoá + "Hoàn tác?", mã ưu đãi
  (chưa có mã nào → báo "không tồn tại"), giỏ trống → "Chưa có sản phẩm nào trong giỏ hàng".
- Trang thanh toán: các trường giống site gốc, chọn Tỉnh → nạp Quận/Huyện, kiểm tra bắt buộc, email, số điện thoại
  Việt Nam (10 số, bắt đầu bằng 0 hoặc +84), chọn Chuyển khoản / Trả tiền khi nhận hàng. Giỏ trống → quay về giỏ hàng.
- Đặt hàng: **không có máy chủ nên đơn không tự gửi đi**. Trang "Đã nhận được đơn hàng" hiện mã đơn, chi tiết, địa chỉ,
  và hướng dẫn khách gửi đơn: "Sao chép đơn hàng" (dán vào Zalo), "Nhắn Zalo", "Gọi 0337.966.906".
  Không hiển thị số tài khoản ngân hàng.
- Nếu shop có email nhận đơn: đặt `ORDER_EMAIL` ở đầu `assets/js/cart.js` → có thêm nút "Gửi qua email" (mở email soạn sẵn).
- Giá, tên, ảnh lấy từ `catalog.js` (21 sản phẩm có nút mua trên các trang đã tải). Muốn đổi giá: sửa file này
  (hoặc sửa trên site gốc rồi chạy lại script chuyển đổi).

## Giới hạn của bản tĩnh

- **Đơn hàng không tự gửi về shop** (xem mục Giỏ hàng & thanh toán). Muốn nhận đơn tự động cần thêm backend
  (form service, Google Sheet, API…) và gọi nó trong hàm `placeOrder` của `cart.js`.
- **Biểu mẫu** (liên hệ, đăng ký email, bình luận) không gửi đi đâu; khi bấm gửi sẽ hiện thông báo kèm hotline 0337.966.906.
- **Tìm kiếm** không hoạt động (bấm tìm chỉ hiện thông báo).
- Link tới sản phẩm chưa tải (site có 28 sản phẩm, bản tĩnh có 12) được trỏ sang một sản phẩm đã tải cùng loại
  (áo → áo, quần → quần), chọn ngẫu nhiên nhưng cố định, không trỏ về chính trang đang xem. Bài viết làm tương tự
  (hiện cả 4 bài đều đã tải nên không cần thay).
- Link tới các trang khác chưa tải (trang 2/3, các trang chính sách, mạng xã hội, chuyển grid/list, "Show 6/9/…") đã bỏ `href`, giữ chữ, có class `is-unlinked`.
- Giữ lại: `tel:` (nút gọi), link Zalo `https://zalo.me/0337966906` ở nút liên hệ nổi.
- Ô chọn sắp xếp ở trang danh mục chỉ để hiển thị.
- Banner động đầu trang chủ: GIF gốc 50 MB được chuyển sang MP4 1,8 MB (`assets/images/s-1.mp4`) + ảnh poster.
- Hai ảnh PNG lớn không trong suốt đã chuyển sang JPG.
- Trang Giới thiệu: site gốc chỉ có dòng "Đang cập nhật…". Bản tĩnh có nội dung viết mới (`.about-dt`, CSS ở cuối
  `assets/css/pages/gioi-thieu.css`), chỉ dùng thông tin có trên site: chất liệu/form trong mô tả sản phẩm, đổi trả 15 ngày,
  freeship từ 999.000đ, cam kết ở footer, địa chỉ, hotline, ảnh sản phẩm.
- Favicon: site gốc không có; bản tĩnh dùng favicon tạo từ logo (nền đen).
