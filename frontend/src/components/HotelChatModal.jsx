import { useEffect, useRef, useState } from 'react';
import { Building2, MessageCircle, Send, X } from 'lucide-react';

const QUICK_QUESTIONS = [
  'Phòng còn trống hôm nay không?',
  'Khách sạn có chỗ gửi xe không?',
  'Có hỗ trợ nhận phòng sớm không?',
];

const getStorageKey = (hotelId) => `staywithus_hotel_chat_${hotelId}`;

const loadMessages = (hotel) => {
  try {
    const raw = localStorage.getItem(getStorageKey(hotel.id_khachsan));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [
    {
      id: 'welcome',
      sender: 'hotel',
      text: `Xin chào! Lễ tân ${hotel.ten_khachsan} rất hân hạnh hỗ trợ bạn. Bạn cần tư vấn thêm về phòng, giờ nhận/trả hay tiện ích nào ạ?`,
      time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
    },
  ];
};

const buildReceptionReply = (hotel, userText) => {
  const lower = userText.toLowerCase();
  if (lower.includes('gửi xe') || lower.includes('đậu xe') || lower.includes('bãi xe')) {
    return `${hotel.ten_khachsan} (${hotel.dia_chi || 'trung tâm'}) có khu vực để xe an toàn cho khách lưu trú. Bạn cứ yên tâm di chuyển đến lễ tân nhé!`;
  }
  if (lower.includes('sớm') || lower.includes('muộn') || lower.includes('giờ')) {
    return `Giờ nhận/trả tiêu chuẩn tại ${hotel.ten_khachsan}: Theo giờ 09:00 – 22:00, Qua đêm 22:00 – 12:00, Theo ngày 14:00 – 12:00. Lễ tân sẽ hỗ trợ linh hoạt nếu phòng trống sẵn ạ.`;
  }
  if (lower.includes('trống') || lower.includes('giá') || lower.includes('phòng')) {
    return `Tình trạng phòng trống và giá theo khung giờ tại ${hotel.ten_khachsan} được cập nhật theo thời gian thực ngay trên trang này. Bạn có thể chọn khung giờ ở phía trên để đặt giữ phòng ngay nhé!`;
  }
  return `Cảm ơn bạn đã nhắn tin cho ${hotel.ten_khachsan}. Lễ tân đã tiếp nhận câu hỏi của bạn và sẽ phản hồi chi tiết trong ít phút.`;
};

/**
 * Hộp thoại trò chuyện trực tiếp giữa Khách hàng và Lễ tân khách sạn.
 */
export default function HotelChatModal({ hotel, open, onClose }) {
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    if (open && hotel?.id_khachsan) {
      setMessages(loadMessages(hotel));
    }
  }, [open, hotel]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  if (!open || !hotel) return null;

  const sendMessage = (text) => {
    const clean = String(text || '').trim();
    if (!clean) return;

    const nowTime = new Date().toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const userMsg = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: clean,
      time: nowTime,
    };

    const replyMsg = {
      id: `h-${Date.now() + 1}`,
      sender: 'hotel',
      text: buildReceptionReply(hotel, clean),
      time: nowTime,
    };

    setMessages((prev) => {
      const next = [...prev, userMsg, replyMsg];
      try {
        localStorage.setItem(getStorageKey(hotel.id_khachsan), JSON.stringify(next.slice(-40)));
      } catch {
        // ignore quota errors
      }
      return next;
    });
    setDraft('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(draft);
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.45)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        zIndex: 9999,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 480,
          height: 540,
          maxHeight: '85vh',
          background: '#ffffff',
          borderRadius: 20,
          boxShadow: '0 24px 48px rgba(15, 23, 42, 0.22)',
          border: '1px solid #e2e8f0',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '14px 18px',
            background: 'var(--primary)',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: '50%',
                background: 'rgba(255,255,255,0.2)',
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
              }}
            >
              <Building2 size={18} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontWeight: 700,
                  fontSize: 15,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {hotel.ten_khachsan}
              </div>
              <div style={{ fontSize: 12, opacity: 0.9, display: 'flex', alignItems: 'center', gap: 5 }}>
                <span
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: '50%',
                    background: '#4ade80',
                    display: 'inline-block',
                  }}
                />
                Lễ tân khách sạn trực tuyến
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp chat"
            style={{
              width: 30,
              height: 30,
              borderRadius: '50%',
              border: 'none',
              background: 'rgba(255,255,255,0.18)',
              color: '#ffffff',
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Messages */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: 16,
            background: '#f8fafc',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          {messages.map((msg) => {
            const isUser = msg.sender === 'user';
            return (
              <div
                key={msg.id}
                style={{
                  alignSelf: isUser ? 'flex-end' : 'flex-start',
                  maxWidth: '82%',
                  background: isUser ? 'var(--primary)' : '#ffffff',
                  color: isUser ? '#ffffff' : '#0f172a',
                  padding: '10px 14px',
                  borderRadius: isUser ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                  border: isUser ? 'none' : '1px solid #e2e8f0',
                  fontSize: 13.5,
                  lineHeight: 1.5,
                }}
              >
                <div>{msg.text}</div>
                <div
                  style={{
                    fontSize: 11,
                    opacity: isUser ? 0.8 : 0.55,
                    marginTop: 4,
                    textAlign: 'right',
                  }}
                >
                  {msg.time}
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        {/* Quick questions */}
        <div
          style={{
            padding: '8px 14px',
            background: '#ffffff',
            borderTop: '1px solid #f1f5f9',
            display: 'flex',
            gap: 6,
            overflowX: 'auto',
          }}
        >
          {QUICK_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => sendMessage(q)}
              style={{
                flexShrink: 0,
                fontSize: 12,
                padding: '5px 10px',
                borderRadius: 999,
                border: '1px solid #cbd5e1',
                background: '#f8fafc',
                color: '#334155',
                cursor: 'pointer',
              }}
            >
              {q}
            </button>
          ))}
        </div>

        {/* Input */}
        <form
          onSubmit={handleSubmit}
          style={{
            padding: '10px 14px',
            background: '#ffffff',
            borderTop: '1px solid #e2e8f0',
            display: 'flex',
            gap: 8,
            alignItems: 'center',
          }}
        >
          <input
            className="input"
            style={{ borderRadius: 999 }}
            placeholder={`Nhắn tin cho ${hotel.ten_khachsan}...`}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <button
            type="submit"
            className="btn btn-primary btn-sm"
            style={{ borderRadius: 999, padding: '10px 14px' }}
            aria-label="Gửi tin nhắn"
          >
            <Send size={15} />
          </button>
        </form>
      </div>
    </div>
  );
}
