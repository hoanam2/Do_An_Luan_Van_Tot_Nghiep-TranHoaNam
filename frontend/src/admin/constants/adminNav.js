import {
  BarChart3,
  CreditCard,
  FileText,
  Gift,
  Handshake,
  Layers,
  MessageSquare,
  Receipt,
  Ticket,
  Users,
} from 'lucide-react';

export const ADMIN_NAV_ITEMS = [
  { id: 'overview', label: 'Tổng quan & Doanh thu', icon: BarChart3, to: '/admin' },
  { id: 'vendors', label: 'Quản lý Đối tác NCC', icon: Handshake, to: '/admin/vendors' },
  { id: 'contracts', label: 'Hợp đồng & Hồ sơ NCC', icon: FileText, to: '/admin/contracts' },
  { id: 'bookings', label: 'Đơn đặt phòng & Hoa hồng', icon: Receipt, to: '/admin/bookings' },
  { id: 'payments', label: 'Quản lý Thanh toán', icon: CreditCard, to: '/admin/payments' },
  { id: 'vouchers', label: 'Voucher toàn sàn', icon: Ticket, to: '/admin/vouchers' },
  { id: 'events', label: 'Sự kiện đặc quyền', icon: Gift, to: '/admin/events' },
  { id: 'customers', label: 'Khách hàng & Lịch sử', icon: Users, to: '/admin/customers' },
  { id: 'reviews', label: 'Kiểm duyệt Đánh giá', icon: MessageSquare, to: '/admin/reviews' },
  { id: 'categories', label: 'Danh mục Nền tảng', icon: Layers, to: '/admin/categories' },
];
