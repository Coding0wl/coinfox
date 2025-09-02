import React, { Component } from 'react';
import styled from 'styled-components';

const NotificationContainer = styled.div`
  position: fixed;
  top: 20px;
  right: 20px;
  z-index: 1000;
  max-width: 350px;
`;

const NotificationItem = styled.div`
  background-color: ${props => 
    props.type === 'alert' ? '#ff6b35' :
    props.type === 'success' ? '#21ce99' : 
    props.type === 'error' ? '#ff4444' : '#333'
  };
  color: white;
  padding: 15px 20px;
  margin-bottom: 10px;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  animation: slideIn 0.3s ease-out;
  max-width: 100%;
  word-wrap: break-word;

  @keyframes slideIn {
    from {
      transform: translateX(100%);
      opacity: 0;
    }
    to {
      transform: translateX(0);
      opacity: 1;
    }
  }

  @media (max-width: 480px) {
    max-width: calc(100vw - 40px);
    right: 20px;
    left: 20px;
  }
`;

const NotificationContent = styled.div`
  flex: 1;
  margin-right: 10px;
`;

const NotificationTitle = styled.h4`
  margin: 0 0 5px 0;
  font-size: 16px;
  font-weight: bold;
`;

const NotificationMessage = styled.p`
  margin: 0;
  font-size: 14px;
  line-height: 1.4;
`;

const NotificationTime = styled.span`
  font-size: 12px;
  opacity: 0.8;
  margin-top: 5px;
  display: block;
`;

const CloseButton = styled.button`
  background: none;
  border: none;
  color: white;
  font-size: 18px;
  cursor: pointer;
  padding: 0;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  
  &:hover {
    background-color: rgba(255, 255, 255, 0.2);
  }
`;

const AlertIcon = styled.span`
  margin-right: 10px;
  font-size: 18px;
`;

class AlertNotification extends Component {
  constructor(props) {
    super(props);
    this.state = {
      notifications: []
    };
  }

  componentDidMount() {
    // Listen for custom alert events
    window.addEventListener('priceAlert', this.handlePriceAlert);
    window.addEventListener('portfolioAlert', this.handlePortfolioAlert);
  }

  componentWillUnmount() {
    window.removeEventListener('priceAlert', this.handlePriceAlert);
    window.removeEventListener('portfolioAlert', this.handlePortfolioAlert);
  }

  handlePriceAlert = (event) => {
    const { alert, currentPrice } = event.detail;
    this.addNotification({
      type: 'alert',
      title: `Price Alert: ${alert.coinSymbol}`,
      message: `${alert.coinSymbol} has ${alert.alertType === 'above' ? 'exceeded' : 'fallen below'} ${alert.targetPrice}. Current price: ${currentPrice}`,
      timestamp: new Date(),
      id: `alert_${Date.now()}`
    });
  }

  handlePortfolioAlert = (event) => {
    const { type, message } = event.detail;
    this.addNotification({
      type: 'alert',
      title: 'Portfolio Alert',
      message: message,
      timestamp: new Date(),
      id: `portfolio_${Date.now()}`
    });
  }

  addNotification = (notification) => {
    this.setState(prevState => ({
      notifications: [...prevState.notifications, notification]
    }));

    // Auto-remove notification after 10 seconds
    setTimeout(() => {
      this.removeNotification(notification.id);
    }, 10000);
  }

  removeNotification = (id) => {
    this.setState(prevState => ({
      notifications: prevState.notifications.filter(n => n.id !== id)
    }));
  }

  getIcon = (type) => {
    switch (type) {
      case 'alert':
        return '🔔';
      case 'success':
        return '✓';
      case 'error':
        return '⚠';
      default:
        return 'ℹ';
    }
  }

  formatTime = (timestamp) => {
    return timestamp.toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  }

  render() {
    const { notifications } = this.state;

    if (notifications.length === 0) {
      return null;
    }

    return (
      <NotificationContainer>
        {notifications.map(notification => (
          <NotificationItem
            key={notification.id}
            type={notification.type}
          >
            <NotificationContent>
              <NotificationTitle>
                <AlertIcon>{this.getIcon(notification.type)}</AlertIcon>
                {notification.title}
              </NotificationTitle>
              <NotificationMessage>
                {notification.message}
              </NotificationMessage>
              <NotificationTime>
                {this.formatTime(notification.timestamp)}
              </NotificationTime>
            </NotificationContent>
            <CloseButton 
              onClick={() => this.removeNotification(notification.id)}
            >
              ×
            </CloseButton>
          </NotificationItem>
        ))}
      </NotificationContainer>
    );
  }
}

// Export utility functions to trigger notifications
export const triggerPriceAlert = (alert, currentPrice) => {
  const event = new CustomEvent('priceAlert', {
    detail: { alert, currentPrice }
  });
  window.dispatchEvent(event);
};

export const triggerPortfolioAlert = (type, message) => {
  const event = new CustomEvent('portfolioAlert', {
    detail: { type, message }
  });
  window.dispatchEvent(event);
};

export default AlertNotification;