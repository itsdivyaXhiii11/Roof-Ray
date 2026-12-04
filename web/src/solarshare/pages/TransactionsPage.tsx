import { useState, useEffect } from 'react';
import { getTransactionsByUser, getMessagesBetweenUsers, addMessage, updateTransaction, generateId, addNotification } from '../utils/store';
import { openRazorpayPayment, formatINR } from '../utils/razorpay';
import type { User, Transaction, Message } from '../data/sampleData';

interface Props { user: User }

export default function TransactionsPage({ user }: Props) {
  const [transactions, setTransactions] = useState(getTransactionsByUser(user.id));
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [payingTx, setPayingTx] = useState<string | null>(null);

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

  // ── Razorpay Payment Handler ──
  const handlePayWithRazorpay = async (tx: Transaction) => {
    setPayingTx(tx.id);
    try {
      const result = await openRazorpayPayment({
        amount: tx.totalAmount,
        currency: 'INR',
        name: 'SolarShare',
        description: `Energy Payment: ${tx.energyKwh} kWh from ${tx.providerName}`,
        prefill: {
          name: user.fullName,
          email: user.email,
          contact: user.mobile,
        },
        notes: {
          transaction_id: tx.id,
          provider: tx.providerName,
          consumer: tx.consumerName,
          energy_kwh: String(tx.energyKwh),
        },
        themeColor: '#2563eb',
      });

      if (result.success) {
        // Payment successful — update transaction
        updateTransaction({
          ...tx,
          paymentStatus: 'completed',
          status: 'completed',
        });
        setTransactions(getTransactionsByUser(user.id));

        // Notify the other party
        addNotification({
          id: generateId('n'),
          userId: tx.providerId === user.id ? tx.consumerId : tx.providerId,
          title: '✅ Payment Received',
          message: `${user.fullName} completed payment of ${formatINR(tx.totalAmount)} for ${tx.energyKwh} kWh via Razorpay (ID: ${result.paymentId?.slice(0, 12)}...).`,
          type: 'transaction',
          read: false,
          createdAt: new Date().toISOString(),
        });

        alert(`✅ Payment successful!\n\nPayment ID: ${result.paymentId}\nAmount: ${formatINR(tx.totalAmount)}\n\nTransaction has been marked as completed.`);
      } else {
        if (result.error !== 'Payment cancelled by user') {
          alert(`❌ Payment failed: ${result.error}`);
        }
      }
    } catch (err: any) {
      alert(`❌ Payment error: ${err.message || 'Something went wrong'}`);
    } finally {
      setPayingTx(null);
    }
  };

  const getOtherParty = (tx: Transaction) => tx.providerId === user.id ? tx.consumerName : tx.providerName;
  const getRole = (tx: Transaction) => tx.providerId === user.id ? 'Provider' : 'Consumer';
  const isConsumer = (tx: Transaction) => tx.consumerId === user.id;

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
                <span>Total: <strong>₹{tx.totalAmount}</strong></span>
                <span className="ss-tx-fee">Fee (5%): ₹{tx.platformFee.toFixed(2)}</span>
                <span className="ss-tx-earnings">Seller gets: ₹{tx.sellerEarnings.toFixed(2)}</span>
              </div>
              <div className="ss-tx-footer">
                <span className={`ss-payment-status ss-payment-${tx.paymentStatus}`}>
                  {tx.paymentStatus === 'completed' ? '✅ Paid' : '⏳ Pending'}
                </span>
                <div className="ss-tx-actions">
                  {/* Consumer: Pay with Razorpay */}
                  {isConsumer(tx) && tx.paymentStatus === 'pending' && tx.status !== 'cancelled' && (
                    <button
                      className="ss-btn ss-btn-sm ss-btn-primary"
                      onClick={() => handlePayWithRazorpay(tx)}
                      disabled={payingTx === tx.id}
                      style={{
                        background: payingTx === tx.id
                          ? 'linear-gradient(135deg, #64748b, #475569)'
                          : 'linear-gradient(135deg, #2563eb, #1d4ed8)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      {payingTx === tx.id ? (
                        <>⏳ Processing...</>
                      ) : (
                        <>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" fill="currentColor"/>
                          </svg>
                          Pay ₹{tx.totalAmount} via Razorpay
                        </>
                      )}
                    </button>
                  )}

                  {/* Provider: Verify Transfer */}
                  {tx.status === 'scheduled' && !isConsumer(tx) && (
                    <button className="ss-btn ss-btn-sm ss-btn-primary" onClick={() => handleVerify(tx)}>
                      Verify Transfer
                    </button>
                  )}
                  {/* Provider: Complete */}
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

              {/* Razorpay Payment Badge for completed payments */}
              {tx.paymentStatus === 'completed' && (
                <div className="ss-razorpay-badge">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="#2563eb">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                  </svg>
                  <span>Paid via Razorpay</span>
                </div>
              )}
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