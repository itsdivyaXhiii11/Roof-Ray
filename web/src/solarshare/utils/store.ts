// Simple local storage-based store for SolarShare data persistence

import {
  sampleUsers, sampleListings, sampleRequests, sampleOffers,
  sampleTransactions, sampleNotifications, sampleCredits, sampleMessages,
  currentUser, providerDashboardData, adminData, environmentalImpact,
  type User, type EnergyListing, type EnergyRequest, type Offer,
  type Transaction, type Notification, type SolarCredit, type Message,
} from '../data/sampleData';

const STORAGE_PREFIX = 'solarshare_';

function getItem<T>(key: string, fallback: T): T {
  try {
    const stored = localStorage.getItem(STORAGE_PREFIX + key);
    if (stored) return JSON.parse(stored);
  } catch {}
  return fallback;
}

function setItem<T>(key: string, value: T): void {
  try {
    localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
  } catch {}
}

// Initialize store with sample data
export function initializeStore(): void {
  if (!localStorage.getItem(STORAGE_PREFIX + 'initialized')) {
    setItem('users', sampleUsers);
    setItem('listings', sampleListings);
    setItem('requests', sampleRequests);
    setItem('offers', sampleOffers);
    setItem('transactions', sampleTransactions);
    setItem('notifications', sampleNotifications);
    setItem('credits', sampleCredits);
    setItem('messages', sampleMessages);
    setItem('currentUser', currentUser);
    setItem('initialized', true);
  }
}

// Users
export function getCurrentUser(): User {
  return getItem('currentUser', currentUser);
}

export function setCurrentUser(user: User): void {
  setItem('currentUser', user);
}

export function getAllUsers(): User[] {
  return getItem('users', sampleUsers);
}

export function getUserById(id: string): User | undefined {
  return getAllUsers().find(u => u.id === id);
}

// Listings
export function getListings(): EnergyListing[] {
  return getItem('listings', sampleListings);
}

export function getActiveListings(): EnergyListing[] {
  return getListings().filter(l => l.status === 'active');
}

export function getListingsByProvider(providerId: string): EnergyListing[] {
  return getListings().filter(l => l.providerId === providerId);
}

export function addListing(listing: EnergyListing): void {
  const listings = getListings();
  listings.push(listing);
  setItem('listings', listings);
}

export function updateListing(listing: EnergyListing): void {
  const listings = getListings().map(l => l.id === listing.id ? listing : l);
  setItem('listings', listings);
}

export function deleteListing(id: string): void {
  const listings = getListings().map(l => l.id === id ? { ...l, status: 'cancelled' as const } : l);
  setItem('listings', listings);
}

// Requests
export function getRequests(): EnergyRequest[] {
  return getItem('requests', sampleRequests);
}

export function getOpenRequests(): EnergyRequest[] {
  return getRequests().filter(r => r.status === 'open');
}

export function getRequestsByConsumer(consumerId: string): EnergyRequest[] {
  return getRequests().filter(r => r.consumerId === consumerId);
}

export function addRequest(request: EnergyRequest): void {
  const requests = getRequests();
  requests.push(request);
  setItem('requests', requests);
}

export function updateRequest(request: EnergyRequest): void {
  const requests = getRequests().map(r => r.id === request.id ? request : r);
  setItem('requests', requests);
}

// Offers
export function getOffers(): Offer[] {
  return getItem('offers', sampleOffers);
}

export function getOffersByProvider(providerId: string): Offer[] {
  return getOffers().filter(o => o.providerId === providerId);
}

export function getOffersByConsumer(consumerId: string): Offer[] {
  return getOffers().filter(o => o.consumerId === consumerId);
}

export function getOffersByRequest(requestId: string): Offer[] {
  return getOffers().filter(o => o.requestId === requestId);
}

export function addOffer(offer: Offer): void {
  const offers = getOffers();
  offers.push(offer);
  setItem('offers', offers);
}

export function updateOffer(offer: Offer): void {
  const offers = getOffers().map(o => o.id === offer.id ? offer : o);
  setItem('offers', offers);
}

// Transactions
export function getTransactions(): Transaction[] {
  return getItem('transactions', sampleTransactions);
}

export function getTransactionsByUser(userId: string): Transaction[] {
  return getTransactions().filter(t => t.providerId === userId || t.consumerId === userId);
}

export function addTransaction(transaction: Transaction): void {
  const transactions = getTransactions();
  transactions.push(transaction);
  setItem('transactions', transactions);
}

export function updateTransaction(transaction: Transaction): void {
  const transactions = getTransactions().map(t => t.id === transaction.id ? transaction : t);
  setItem('transactions', transactions);
}

// Notifications
export function getNotifications(): Notification[] {
  return getItem('notifications', sampleNotifications);
}

export function getNotificationsByUser(userId: string): Notification[] {
  return getNotifications().filter(n => n.userId === userId);
}

export function getUnreadCount(userId: string): number {
  return getNotificationsByUser(userId).filter(n => !n.read).length;
}

export function addNotification(notification: Notification): void {
  const notifications = getNotifications();
  notifications.unshift(notification);
  setItem('notifications', notifications);
}

export function markNotificationRead(id: string): void {
  const notifications = getNotifications().map(n => n.id === id ? { ...n, read: true } : n);
  setItem('notifications', notifications);
}

export function markAllRead(userId: string): void {
  const notifications = getNotifications().map(n => n.userId === userId ? { ...n, read: true } : n);
  setItem('notifications', notifications);
}

// Solar Credits
export function getCredits(): SolarCredit[] {
  return getItem('credits', sampleCredits);
}

export function getCreditsByUser(userId: string): SolarCredit[] {
  return getCredits().filter(c => c.userId === userId);
}

export function getTotalCredits(userId: string): number {
  return getCreditsByUser(userId)
    .reduce((sum, c) => c.type === 'earned' || c.type === 'bonus' ? sum + c.amount : sum - c.amount, 0);
}

export function addCredit(credit: SolarCredit): void {
  const credits = getCredits();
  credits.push(credit);
  setItem('credits', credits);
}

// Messages
export function getMessages(): Message[] {
  return getItem('messages', sampleMessages);
}

export function getMessagesBetweenUsers(userId1: string, userId2: string): Message[] {
  return getMessages().filter(m =>
    (m.senderId === userId1 && m.receiverId === userId2) ||
    (m.senderId === userId2 && m.receiverId === userId1)
  );
}

export function addMessage(message: Message): void {
  const messages = getMessages();
  messages.push(message);
  setItem('messages', messages);
}

// Provider Dashboard Data
export function getProviderDashboard(userId: string) {
  const transactions = getTransactionsByUser(userId).filter(t => t.providerId === userId);
  const listings = getListingsByProvider(userId);
  const totalEnergyShared = transactions.reduce((s, t) => s + t.energyKwh, 0);
  const totalEarnings = transactions.reduce((s, t) => s + t.sellerEarnings, 0);
  const credits = getTotalCredits(userId);
  const activeRequests = getOpenRequests().filter(r => {
    const provider = getUserById(userId);
    return provider && r.pinCode.startsWith(provider.pinCode.substring(0, 3));
  }).length;

  return {
    totalGeneration: providerDashboardData.totalGeneration,
    householdConsumption: providerDashboardData.householdConsumption,
    surplusEnergy: providerDashboardData.surplusEnergy,
    energyShared: totalEnergyShared || providerDashboardData.energyShared,
    totalEarnings: totalEarnings || providerDashboardData.totalEarnings,
    rewardCredits: credits || providerDashboardData.rewardCredits,
    activeRequests,
  };
}

// Smart Matching
export function findMatchingProviders(request: EnergyRequest): Array<{
  listing: EnergyListing;
  provider: User;
  matchPercent: number;
  distance: number;
}> {
  const listings = getActiveListings();
  const results: Array<{ listing: EnergyListing; provider: User; matchPercent: number; distance: number }> = [];

  for (const listing of listings) {
    const provider = getUserById(listing.providerId);
    if (!provider) continue;

    // Calculate distance score (0-30 points)
    const samePinPrefix = listing.pinCode.substring(0, 3) === request.pinCode.substring(0, 3);
    const distance = samePinPrefix ? Math.abs(parseInt(listing.pinCode) - parseInt(request.pinCode)) / 10 : 5;
    const distanceScore = samePinPrefix ? Math.max(0, 30 - distance * 5) : 10;

    // Calculate capacity score (0-30 points)
    const capacityRatio = listing.capacityKwh / request.requiredKwh;
    const capacityScore = capacityRatio >= 1 ? 30 : Math.max(0, capacityRatio * 30);

    // Calculate date match (0-20 points)
    const dateScore = listing.availableDate === request.date ? 20 : 10;

    // Calculate time overlap (0-10 points)
    const ls = parseInt(listing.startTime.split(':')[0]);
    const le = parseInt(listing.endTime.split(':')[0]);
    const rs = parseInt(request.startTime.split(':')[0]);
    const re = parseInt(request.endTime.split(':')[0]);
    const overlap = Math.min(le, re) - Math.max(ls, rs);
    const timeScore = overlap > 0 ? Math.min(10, overlap * 2) : 0;

    // Calculate price score (0-10 points)
    const priceScore = listing.pricePerKwh <= request.maxPricePerKwh ? 10 : Math.max(0, 10 - (listing.pricePerKwh - request.maxPricePerKwh) * 5);

    const totalScore = distanceScore + capacityScore + dateScore + timeScore + priceScore;
    const matchPercent = Math.round((totalScore / 100) * 100);

    if (matchPercent > 20) {
      results.push({ listing, provider, matchPercent, distance: Math.round(distance * 10) / 10 });
    }
  }

  return results.sort((a, b) => b.matchPercent - a.matchPercent);
}

// Generate IDs
let idCounter = Date.now();
export function generateId(prefix: string): string {
  return `${prefix}_${++idCounter}`;
}