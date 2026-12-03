// Sample data for SolarShare prototype

export interface User {
  id: string;
  fullName: string;
  email: string;
  mobile: string;
  address: string;
  pinCode: string;
  role: 'provider' | 'consumer' | 'both';
  rating: number;
  totalTransactions: number;
  joinedAt: string;
  avatar?: string;
}

export interface EnergyListing {
  id: string;
  providerId: string;
  providerName: string;
  providerRating: number;
  capacityKwh: number;
  minQuantityKwh: number;
  pricePerKwh: number;
  availableDate: string;
  startTime: string;
  endTime: string;
  radius: number;
  location: string;
  pinCode: string;
  status: 'active' | 'paused' | 'cancelled' | 'completed';
  conditions: string;
  createdAt: string;
}

export interface EnergyRequest {
  id: string;
  consumerId: string;
  consumerName: string;
  requiredKwh: number;
  date: string;
  startTime: string;
  endTime: string;
  maxPricePerKwh: number;
  pinCode: string;
  location: string;
  urgency: 'low' | 'medium' | 'high' | 'emergency';
  message: string;
  status: 'open' | 'matched' | 'accepted' | 'completed' | 'cancelled';
  createdAt: string;
}

export interface Offer {
  id: string;
  requestId: string;
  providerId: string;
  providerName: string;
  consumerId: string;
  consumerName: string;
  offeredKwh: number;
  offeredPrice: number;
  message: string;
  status: 'pending' | 'accepted' | 'rejected' | 'countered' | 'withdrawn';
  createdAt: string;
}

export interface Transaction {
  id: string;
  listingId: string;
  requestId: string;
  offerId: string;
  providerId: string;
  providerName: string;
  consumerId: string;
  consumerName: string;
  energyKwh: number;
  pricePerKwh: number;
  totalAmount: number;
  platformFee: number;
  sellerEarnings: number;
  date: string;
  startTime: string;
  endTime: string;
  status: 'scheduled' | 'verified' | 'completed' | 'cancelled' | 'disputed';
  paymentStatus: 'pending' | 'completed' | 'refunded';
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'request' | 'offer' | 'accept' | 'reject' | 'transaction' | 'credit' | 'system';
  read: boolean;
  createdAt: string;
}

export interface SolarCredit {
  id: string;
  userId: string;
  amount: number;
  type: 'earned' | 'redeemed' | 'bonus';
  description: string;
  transactionId?: string;
  createdAt: string;
}

export interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  transactionId?: string;
  text: string;
  read: boolean;
  createdAt: string;
}

// Sample Users
export const sampleUsers: User[] = [
  { id: 'u1', fullName: 'Priya Sharma', email: 'priya@example.com', mobile: '9876543210', address: '12, Green Park Colony', pinCode: '560001', role: 'provider', rating: 4.8, totalTransactions: 15, joinedAt: '2025-06-15' },
  { id: 'u2', fullName: 'Rahul Verma', email: 'rahul@example.com', mobile: '9876543211', address: '45, Sunshine Apartments', pinCode: '560002', role: 'consumer', rating: 4.5, totalTransactions: 8, joinedAt: '2025-07-20' },
  { id: 'u3', fullName: 'Ananya Patel', email: 'ananya@example.com', mobile: '9876543212', address: '78, Lake View Road', pinCode: '560001', role: 'both', rating: 4.9, totalTransactions: 22, joinedAt: '2025-05-10' },
  { id: 'u4', fullName: 'Vikram Singh', email: 'vikram@example.com', mobile: '9876543213', address: '33, Palm Grove', pinCode: '560003', role: 'provider', rating: 4.6, totalTransactions: 12, joinedAt: '2025-08-01' },
  { id: 'u5', fullName: 'Meera Reddy', email: 'meera@example.com', mobile: '9876543214', address: '56, Silver Oaks', pinCode: '560002', role: 'consumer', rating: 4.3, totalTransactions: 5, joinedAt: '2025-09-12' },
  { id: 'u6', fullName: 'Arjun Nair', email: 'arjun@example.com', mobile: '9876543215', address: '90, Riverside Enclave', pinCode: '560001', role: 'provider', rating: 4.7, totalTransactions: 18, joinedAt: '2025-04-20' },
  { id: 'u7', fullName: 'Deepa Iyer', email: 'deepa@example.com', mobile: '9876543216', address: '21, Harmony Heights', pinCode: '560003', role: 'both', rating: 4.4, totalTransactions: 9, joinedAt: '2025-10-05' },
  { id: 'u8', fullName: 'Karthik Rao', email: 'karthik@example.com', mobile: '9876543217', address: '67, Sunrise Colony', pinCode: '560004', role: 'consumer', rating: 4.2, totalTransactions: 3, joinedAt: '2025-11-01' },
];

// Sample Energy Listings
export const sampleListings: EnergyListing[] = [
  { id: 'l1', providerId: 'u1', providerName: 'Priya Sharma', providerRating: 4.8, capacityKwh: 12, minQuantityKwh: 2, pricePerKwh: 5, availableDate: '2025-12-05', startTime: '09:00', endTime: '15:00', radius: 3, location: 'Green Park Colony', pinCode: '560001', status: 'active', conditions: 'Available for residential use only', createdAt: '2025-12-01T10:00:00Z' },
  { id: 'l2', providerId: 'u3', providerName: 'Ananya Patel', providerRating: 4.9, capacityKwh: 15, minQuantityKwh: 3, pricePerKwh: 4.5, availableDate: '2025-12-05', startTime: '10:00', endTime: '16:00', radius: 5, location: 'Lake View Road', pinCode: '560001', status: 'active', conditions: 'Prefer regular weekly arrangement', createdAt: '2025-12-01T11:00:00Z' },
  { id: 'l3', providerId: 'u4', providerName: 'Vikram Singh', providerRating: 4.6, capacityKwh: 8, minQuantityKwh: 1, pricePerKwh: 6, availableDate: '2025-12-06', startTime: '08:00', endTime: '12:00', radius: 2, location: 'Palm Grove', pinCode: '560003', status: 'active', conditions: 'First-time sharers welcome', createdAt: '2025-12-02T09:00:00Z' },
  { id: 'l4', providerId: 'u6', providerName: 'Arjun Nair', providerRating: 4.7, capacityKwh: 10, minQuantityKwh: 2, pricePerKwh: 5.5, availableDate: '2025-12-05', startTime: '11:00', endTime: '17:00', radius: 4, location: 'Riverside Enclave', pinCode: '560001', status: 'active', conditions: 'Weekend sharing preferred', createdAt: '2025-12-01T14:00:00Z' },
  { id: 'l5', providerId: 'u7', providerName: 'Deepa Iyer', providerRating: 4.4, capacityKwh: 6, minQuantityKwh: 1, pricePerKwh: 4, availableDate: '2025-12-07', startTime: '09:00', endTime: '13:00', radius: 3, location: 'Harmony Heights', pinCode: '560003', status: 'active', conditions: 'Flexible timing available', createdAt: '2025-12-02T16:00:00Z' },
  { id: 'l6', providerId: 'u1', providerName: 'Priya Sharma', providerRating: 4.8, capacityKwh: 10, minQuantityKwh: 2, pricePerKwh: 5, availableDate: '2025-12-07', startTime: '10:00', endTime: '14:00', radius: 3, location: 'Green Park Colony', pinCode: '560001', status: 'active', conditions: '', createdAt: '2025-12-03T08:00:00Z' },
];

// Sample Energy Requests
export const sampleRequests: EnergyRequest[] = [
  { id: 'r1', consumerId: 'u2', consumerName: 'Rahul Verma', requiredKwh: 5, date: '2025-12-05', startTime: '10:00', endTime: '14:00', maxPricePerKwh: 6, pinCode: '560002', location: 'Sunshine Apartments', urgency: 'medium', message: 'Need 5 kWh for home appliances during the day', status: 'open', createdAt: '2025-12-03T09:00:00Z' },
  { id: 'r2', consumerId: 'u5', consumerName: 'Meera Reddy', requiredKwh: 3, date: '2025-12-06', startTime: '09:00', endTime: '12:00', maxPricePerKwh: 5, pinCode: '560002', location: 'Silver Oaks', urgency: 'high', message: 'Need power for work-from-home setup', status: 'open', createdAt: '2025-12-03T10:30:00Z' },
  { id: 'r3', consumerId: 'u8', consumerName: 'Karthik Rao', requiredKwh: 8, date: '2025-12-05', startTime: '14:00', endTime: '18:00', maxPricePerKwh: 5.5, pinCode: '560004', location: 'Sunrise Colony', urgency: 'low', message: 'Evening power requirement for family gathering', status: 'open', createdAt: '2025-12-02T15:00:00Z' },
];

// Sample Offers
export const sampleOffers: Offer[] = [
  { id: 'o1', requestId: 'r1', providerId: 'u1', providerName: 'Priya Sharma', consumerId: 'u2', consumerName: 'Rahul Verma', offeredKwh: 5, offeredPrice: 5, message: 'I can provide 5 kWh at ₹5/kWh within your time slot', status: 'pending', createdAt: '2025-12-03T11:00:00Z' },
];

// Sample Transactions
export const sampleTransactions: Transaction[] = [
  { id: 't1', listingId: 'l1', requestId: 'r1', offerId: 'o1', providerId: 'u1', providerName: 'Priya Sharma', consumerId: 'u3', consumerName: 'Ananya Patel', energyKwh: 5, pricePerKwh: 5, totalAmount: 25, platformFee: 1.25, sellerEarnings: 23.75, date: '2025-12-01', startTime: '10:00', endTime: '14:00', status: 'completed', paymentStatus: 'completed', createdAt: '2025-11-30T10:00:00Z' },
  { id: 't2', listingId: 'l2', requestId: 'r2', offerId: 'o2', providerId: 'u3', providerName: 'Ananya Patel', consumerId: 'u2', consumerName: 'Rahul Verma', energyKwh: 4, pricePerKwh: 4.5, totalAmount: 18, platformFee: 0.9, sellerEarnings: 17.1, date: '2025-11-28', startTime: '11:00', endTime: '15:00', status: 'completed', paymentStatus: 'completed', createdAt: '2025-11-27T14:00:00Z' },
  { id: 't3', listingId: 'l4', requestId: 'r3', offerId: 'o3', providerId: 'u6', providerName: 'Arjun Nair', consumerId: 'u5', consumerName: 'Meera Reddy', energyKwh: 3, pricePerKwh: 5.5, totalAmount: 16.5, platformFee: 0.83, sellerEarnings: 15.67, date: '2025-12-03', startTime: '09:00', endTime: '12:00', status: 'scheduled', paymentStatus: 'pending', createdAt: '2025-12-02T10:00:00Z' },
];

// Sample Notifications
export const sampleNotifications: Notification[] = [
  { id: 'n1', userId: 'u1', title: 'New Energy Request', message: 'Rahul Verma needs 5 kWh near Green Park Colony', type: 'request', read: false, createdAt: '2025-12-03T09:05:00Z' },
  { id: 'n2', userId: 'u1', title: 'Offer Accepted', message: 'Ananya Patel accepted your energy offer of 5 kWh', type: 'accept', read: false, createdAt: '2025-12-01T11:30:00Z' },
  { id: 'n3', userId: 'u2', title: 'Offer Received', message: 'Priya Sharma offered 5 kWh at ₹5/kWh', type: 'offer', read: true, createdAt: '2025-12-03T11:05:00Z' },
  { id: 'n4', userId: 'u2', title: 'Transaction Completed', message: 'Your energy purchase of 4 kWh from Ananya Patel is complete', type: 'transaction', read: true, createdAt: '2025-11-28T16:00:00Z' },
  { id: 'n5', userId: 'u3', title: 'Solar Credits Earned', message: 'You earned 40 Solar Credits for sharing 4 kWh', type: 'credit', read: false, createdAt: '2025-11-28T16:05:00Z' },
  { id: 'n6', userId: 'u1', title: 'New Request in Your Area', message: 'Karthik Rao needs 8 kWh in Sunrise Colony', type: 'request', read: false, createdAt: '2025-12-02T15:05:00Z' },
];

// Sample Solar Credits
export const sampleCredits: SolarCredit[] = [
  { id: 'c1', userId: 'u1', amount: 50, type: 'earned', description: 'Shared 5 kWh with Ananya Patel', transactionId: 't1', createdAt: '2025-12-01T14:00:00Z' },
  { id: 'c2', userId: 'u3', amount: 40, type: 'earned', description: 'Shared 4 kWh with Rahul Verma', transactionId: 't2', createdAt: '2025-11-28T15:00:00Z' },
  { id: 'c3', userId: 'u6', amount: 30, type: 'earned', description: 'Shared 3 kWh with Meera Reddy', transactionId: 't3', createdAt: '2025-12-03T12:00:00Z' },
  { id: 'c4', userId: 'u4', amount: 20, type: 'earned', description: 'Shared 2 kWh bonus for new provider signup', createdAt: '2025-08-01T10:00:00Z' },
  { id: 'c5', userId: 'u1', amount: 10, type: 'bonus', description: 'Welcome bonus for joining SolarShare', createdAt: '2025-06-15T10:00:00Z' },
];

// Sample Messages
export const sampleMessages: Message[] = [
  { id: 'm1', senderId: 'u1', receiverId: 'u2', text: 'Hi Rahul, I can provide 5 kWh tomorrow between 10 AM and 2 PM. Is that suitable?', read: true, createdAt: '2025-12-03T11:00:00Z' },
  { id: 'm2', senderId: 'u2', receiverId: 'u1', text: 'Yes, that works perfectly! Please confirm the price.', read: true, createdAt: '2025-12-03T11:05:00Z' },
  { id: 'm3', senderId: 'u1', receiverId: 'u2', text: 'The price is ₹5/kWh as listed. Total will be ₹25 for 5 kWh.', read: true, createdAt: '2025-12-03T11:10:00Z' },
  { id: 'm4', senderId: 'u2', receiverId: 'u1', text: 'Great, I accept! Thank you.', read: false, createdAt: '2025-12-03T11:15:00Z' },
];

// Current logged-in user (for demo)
export const currentUser: User = {
  id: 'u1',
  fullName: 'Priya Sharma',
  email: 'priya@example.com',
  mobile: '9876543210',
  address: '12, Green Park Colony',
  pinCode: '560001',
  role: 'provider',
  rating: 4.8,
  totalTransactions: 15,
  joinedAt: '2025-06-15',
};

export const providerDashboardData = {
  totalGeneration: 156,
  householdConsumption: 89,
  surplusEnergy: 67,
  energyShared: 45,
  totalEarnings: 225,
  rewardCredits: 60,
  activeRequests: 3,
};

export const adminData = {
  totalHouseholds: 156,
  totalProviders: 48,
  totalConsumers: 108,
  totalEnergyShared: 2340,
  totalRequests: 892,
  completedTransactions: 412,
  totalMarketplaceValue: 11700,
  activeNeighbourhoods: 12,
};

export const environmentalImpact = {
  totalEnergyShared: 2340,
  carbonAvoided: 1872,
  participatingHouseholds: 156,
  monthlyStats: [
    { month: 'Jul', energy: 180 },
    { month: 'Aug', energy: 220 },
    { month: 'Sep', energy: 260 },
    { month: 'Oct', energy: 310 },
    { month: 'Nov', energy: 380 },
    { month: 'Dec', energy: 420 },
  ],
  leaderboard: [
    { name: 'Ananya Patel', energy: 340, credits: 3400 },
    { name: 'Priya Sharma', energy: 280, credits: 2800 },
    { name: 'Arjun Nair', energy: 220, credits: 2200 },
    { name: 'Vikram Singh', energy: 180, credits: 1800 },
    { name: 'Deepa Iyer', energy: 150, credits: 1500 },
  ],
};
