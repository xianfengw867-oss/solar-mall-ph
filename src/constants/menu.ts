export const MENU_CONFIG = [
  {
    title: '仪表盘',
    path: '/dashboard',
    icon: 'Home',
    roles: ['END_USER', 'CHANNEL_PARTNER', 'DEALER', 'SALES_REP'],
  },
  {
    title: '订单管理',
    path: '/orders',
    icon: 'ShoppingCart',
    roles: ['END_USER', 'CHANNEL_PARTNER', 'DEALER', 'SALES_REP'],
  },
  {
    title: '积分管理',
    path: '/points',
    icon: 'Star',
    roles: ['END_USER', 'CHANNEL_PARTNER', 'DEALER'],
  },
  {
    title: '个人中心',
    path: '/profile',
    icon: 'User',
    roles: ['END_USER', 'CHANNEL_PARTNER', 'DEALER', 'SALES_REP'],
  },
  {
    title: '我的电站',
    path: '/stations',
    icon: 'Zap',
    roles: ['END_USER', 'CHANNEL_PARTNER'],
  },
  {
    title: '运维预约',
    path: '/maintenance',
    icon: 'Tool',
    roles: ['END_USER'],
  },
  {
    title: '我的客户',
    path: '/clients',
    icon: 'Users',
    roles: ['CHANNEL_PARTNER'],
  },
  {
    title: '电站运营',
    path: '/station-ops',
    icon: 'Activity',
    roles: ['CHANNEL_PARTNER'],
  },
  {
    title: '物流发货',
    path: '/logistics',
    icon: 'Truck',
    roles: ['DEALER'],
  },
  {
    title: '批量下单',
    path: '/bulk-order',
    icon: 'PackagePlus',
    roles: ['DEALER'],
  },
  {
    title: '我的团队',
    path: '/team',
    icon: 'Users2',
    roles: ['SALES_REP'],
  },
  {
    title: '佣金管理',
    path: '/commissions',
    icon: 'DollarSign',
    roles: ['SALES_REP'],
  },
];
