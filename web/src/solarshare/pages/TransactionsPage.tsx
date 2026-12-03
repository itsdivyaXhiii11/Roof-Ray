import { useState, useEffect } from 'react';
import { getTransactionsByUser, getMessagesBetweenUsers, addMessage, updateTransaction, generateId, addNotification } from '../utils/store';
import type { User, Transaction, Message } from '../data/sampleData';

interface Props { user: User }

export default function TransactionsPage({ user }: Props) {
  const [transactions, setTransactions] = useState(getTransactionsByUser(user.id));
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');

  useEffect(() => {
    setTransactions(getTransactionsByUser(user.id));
  }, [user.id]);

  const filtered = transactions.filter(t => {
    if (filter === 'active') return t.status === 'scheduled' || t.status === 'verified';
    if (filter === 'completed') return t.status === 'completed';
    return true;
  });

  const openChat = (tx: Transaction) => {
    setSelectedTx(tx);
    const otherId = tx.providerId === user.id ? tx.consumerId : tx.providerId;
    setMessages(getMessagesBetweenUsers(user.id, otherId));
  };

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedTx) return;
    const otherId = selectedTx.providerId === user.id ? selectedTx.consumerId : selectedTx.providerId;
    const msg: Message = {
      id: generateId('m'),
      senderId: user.id,
      receiverId: otherId,
      transactionId: selectedTx.id,
      text: newMessage.trim(),
      read: false,
      createdAt: new Date().toISOString(),
    };
    addMessage(msg);
    setMessages(getMessagesBetweenUsers(user.id, otherId));
    setNewMessage('');
  };

  const handleVerify = (tx: Transaction) => {
    updateTransaction({ ...tx, status: 'verified' });
    setTransactions(getTransactionsByUser(user.id));
    addNotification({
      id: generateId('n'),
      userId: tx.providerId === user.id ? tx.consumerId : tx.providerId,
      title: 'Energy Transfer Verified',
      message: `${user.fullName} has verified the energy transfer of ${tx.energyKwh} kWh.`,
      type: 'transaction',
      read: false,
      createdAt: new Date().toISOString(),
    });
  };

  const handleComplete = (tx: Transaction) => {
    updateTransaction({ ...tx, status: 'completed', paymentStatus: 'completed' });
    setTransactions(getTransactionsByUser(user.id));
  };

  const getOtherParty = (tx: Transaction) => tx.providerId === user.id ? tx.consumerName : tx.providerName;
  const getRole = (tx: Transaction) => tx.providerId === user.id ? 'Provider' : 'Consumer';

  return (
    <div className="ss-page">
      <div className="ss-page-header">
        <h1>💳 My Transactions</h1>
        <p>Track your energy sharing transactions and payments.</p>
      </div>

      <div className="ss-tabs">
        <button className={`ss-tab ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>All</button>
        <button className={`ss-tab ${filter === 'active' ? 'active' : ''}`} onClick={() => setFilter('active')}>Active</button>
        <button className={`ss-tab ${filter === 'completed' ? 'active' : ''}`} onClick={() => setFilter('completed')}>Completed</button>
      </div>

      {filtered.length === 0 ? (
        <div className="ss-empty"><p>No transactions found.</p></div>
      ) : (
        <div className="ss-transaction-list">
          {filtered.map(tx => (
            <div key={tx.id} className="ss-transaction-card">
              <div className="ss-tx-header">
                <div className="ss-tx-party">
                  <strong>{getOtherParty(tx)}</strong>
                  <span className="ss-tx-role">{getRole(tx)}</span>
                </div>
                <span className={`ss-status ss-status-${tx.status}`}>{tx.status}</span>
              </div>
              <div className="ss-tx-details">
                <span>⚡ {tx.energyKwh} kWh</span>
                <span>💰 ₹{tx.pricePerKwh}/kWh</span>
                <span>💵 ₹{tx.totalAmount}</span>
                <span>📅 {tx.date}</span>
                <span>🕐 {tx.startTime} - {tx.endTime}</span>
              </div>
              <div className="ss-tx-pricing">
                <span>Total: ₹{tx.totalAmount}</span>
                <span className="ss-tx-fee">Fee (5%): ₹{tx.platformFee.toFixed(2)}</span>
                <span className="ss-tx-earnings">Seller gets: ₹{tx.sellerEarnings.toFixed(2)}</span>
              </div>
              <div className="ss-tx-footer">
                <span className={`ss-payment-status ss-payment-${tx.paymentStatus}`}>
                  {tx.paymentStatus === 'completed' ? '✅ Paid' : '⏳ Pending'}
                </span>
                <div className="ss-tx-actions">
                  {tx.status === 'scheduled' && (
                    <button className="ss-btn ss-btn-sm ss-btn-primary" onClick={() => handleVerify(tx)}>
                      Verify Transfer
                    </button>
                  )}
                  {tx.status === 'verified' && (
                    <button className="ss-btn ss-btn-sm ss-btn-primary" onClick={() => handleComplete(tx)}>
                      Complete Transaction
                    </button>
                  )}
                  <button className="ss-btn ss-btn-sm ss-btn-outline" onClick={() => openChat(tx)}>
                    💬 Chat
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Chat Modal */}
      {selectedTx && (
        <div className="ss-modal-overlay" onClick={() => setSelectedTx(null)}>
          <div className="ss-modal ss-modal-chat" onClick={e => e.stopPropagation()}>
            <div className="ss-modal-header">
              <h2>💬 Chat with {getOtherParty(selectedTx)}</h2>
              <button className="ss-modal-close" onClick={() => setSelectedTx(null)}>✕</button>
            </div>
            <div className="ss-chat-messages">
              {messages.length === 0 ? (
                <p className="ss-empty">No messages yet. Start the conversation!</p>
              ) : (
                messages.map(m => (
                  <div key={m.id} className={`ss-chat-msg ${m.senderId === user.id ? 'sent' : 'received'}`}>
                    <div className="ss-chat-bubble">{m.text}</div>
                    <small>{new Date(m.createdAt).toLocaleTimeString()}</small>
                  </div>
                ))
              )}
            </div>
            <form onSubmit={sendMessage} className="ss-chat-input">
              <input type="text" value={newMessage} onChange={e => setNewMessage(e.target.value)} placeholder="Type a message..." />
              <button type="submit" className="ss-btn ss-btn-primary ss-btn-sm">Send</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}