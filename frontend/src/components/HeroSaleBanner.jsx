import { Film, Gift, Heart, Home, KeyRound, Percent, Sparkles } from 'lucide-react';

const SHOWCASE_CARDS = [
  {
    id: 'love',
    title: 'Tình yêu',
    icon: Heart,
    query: 'Khách sạn lãng mạn cho cặp đôi có bồn tắm đôi',
    image:
      'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'homestay',
    title: 'Chill homestay',
    icon: Home,
    query: 'Homestay studio ban công thoáng mát tại TP. Hồ Chí Minh',
    image:
      'https://images.unsplash.com/photo-1595576508898-0ad5c879a061?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'cinema',
    title: 'Phòng phim',
    icon: Film,
    query: 'Khách sạn mini có máy chiếu Netflix xem phim tại phòng',
    image:
      'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'private',
    title: 'Check-in kín đáo',
    icon: KeyRound,
    query: 'Khách sạn riêng tư kín đáo đặt theo giờ nhanh',
    image:
      'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'staycation',
    title: 'Staycation',
    icon: Sparkles,
    query: 'Resort hoặc boutique hotel nghỉ dưỡng cuối tuần tại TP. Hồ Chí Minh',
    image:
      'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=400&q=80',
  },
];

export default function HeroSaleBanner({ onSelectCard, onCopyDeal }) {
  return (
    <div className="sale-hero-banner">
      <div className="sale-hero-bokeh" aria-hidden="true" />
      <div className="container sale-hero-inner">
        {/* Cụm trái-giữa: 2 thẻ ưu đãi xếp dọc giống ảnh mẫu */}
        <div className="sale-badges-stack">
          <button
            type="button"
            className="sale-promo-badge"
            onClick={() => onCopyDeal?.('WELCOME10')}
            title="Nhấn để sao chép mã ưu đãi"
          >
            <span className="sale-badge-icon">
              <Percent size={15} strokeWidth={2.8} />
            </span>
            <div className="sale-badge-big">
              GIẢM <strong>20%</strong>
            </div>
            <div className="sale-badge-sub">THỨ 7 MỖI TUẦN</div>
          </button>

          <button
            type="button"
            className="sale-promo-badge"
            onClick={() => onCopyDeal?.('GIAM200K')}
            title="Nhấn để sao chép mã ưu đãi"
          >
            <span className="sale-badge-icon">
              <Gift size={15} strokeWidth={2.5} />
            </span>
            <div className="sale-badge-big">
              TẶNG <strong>50K</strong>
            </div>
            <div className="sale-badge-sub">Nếu không nhận được phòng</div>
          </button>
        </div>

        {/* Cụm phải: 5 thẻ dọc bo tròn hiển thị các loại hình phòng nổi bật */}
        <div className="sale-showcase-fan">
          {SHOWCASE_CARDS.map((card, idx) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                className={`sale-fan-card sale-fan-${idx}`}
                onClick={() => onSelectCard?.(card.query)}
              >
                <div className="sale-fan-top">
                  <Icon size={20} strokeWidth={2} />
                  <span>{card.title}</span>
                </div>
                <div className="sale-fan-photo">
                  <img src={card.image} alt={card.title} />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
