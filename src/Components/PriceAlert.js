import React, { Component } from 'react';
import styled from 'styled-components';
import { translationStrings } from '../Utils/i18n';
import { showNotification } from './Notifications';

const AlertWrapper = styled.div`
  margin: 20px auto;
  padding: 20px;
  max-width: 1100px;
  background-color: #2a2a2c;
  border-radius: 8px;
`;

const Title = styled.h3`
  color: white;
  margin-bottom: 20px;
  font-weight: 300;
`;

const AlertForm = styled.form`
  display: flex;
  flex-direction: column;
  gap: 15px;
`;

const FormGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const Label = styled.label`
  color: white;
  font-size: 14px;
  font-weight: 300;
`;

const Input = styled.input`
  width: 100%;
  font-family: Roboto, sans-serif;
  font-size: 16px;
  padding: 10px;
  height: 36px;
  box-sizing: border-box;
  background-color: #333;
  color: white;
  border: 1px solid #555;
  border-radius: 4px;
  
  &:focus {
    outline: none;
    border-color: #21ce99;
  }
  
  ::placeholder {
    color: #aaa;
    opacity: 1;
  }
`;

const Select = styled.select`
  width: 100%;
  font-family: Roboto, sans-serif;
  font-size: 16px;
  padding: 10px;
  height: 36px;
  box-sizing: border-box;
  background-color: #333;
  color: white;
  border: 1px solid #555;
  border-radius: 4px;
  
  &:focus {
    outline: none;
    border-color: #21ce99;
  }
`;

const SubmitButton = styled.button`
  width: 100%;
  font-family: Roboto, sans-serif;
  font-weight: 100;
  background-color: rgb(33, 206, 153);
  color: white;
  border: none;
  font-size: 18px;
  line-height: 20px;
  margin: 10px 0px;
  height: 40px;
  box-sizing: border-box;
  cursor: pointer;
  border-radius: 4px;
  position: relative;
  
  ::after {
    content: '';
    position: absolute;
    z-index: -1;
    top: 0px;
    left: 0px;
    width: 100%;
    height: 100%;
    opacity: 0;
    box-shadow: 0px 0px 6px 2px #21ce99;
    -webkit-transition: all 0.6s cubic-bezier(0.165, 0.84, 0.44, 1);
    transition: all 0.6s cubic-bezier(0.165, 0.84, 0.44, 1);
  }
  
  :hover::after {
    opacity: 1;
  }
`;

const AlertList = styled.div`
  margin-top: 30px;
`;

const AlertItem = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px;
  margin-bottom: 10px;
  background-color: #333;
  border-radius: 4px;
  border-left: 4px solid ${props => props.triggered ? '#ff4444' : props.active ? '#21ce99' : '#666'};
`;

const AlertInfo = styled.div`
  flex: 1;
  color: white;
`;

const AlertCoin = styled.span`
  font-weight: bold;
  text-transform: uppercase;
  margin-right: 10px;
`;

const AlertCondition = styled.span`
  margin-right: 10px;
`;

const AlertPrice = styled.span`
  color: #21ce99;
  margin-right: 10px;
`;

const AlertStatus = styled.span`
  font-size: 12px;
  padding: 4px 8px;
  border-radius: 12px;
  background-color: ${props => 
    props.status === 'triggered' ? '#ff4444' :
    props.status === 'active' ? '#21ce99' : '#666'
  };
  color: white;
`;

const DeleteButton = styled.button`
  background: none;
  border: none;
  color: #ff4444;
  cursor: pointer;
  font-size: 16px;
  padding: 5px 10px;
  
  &:hover {
    background-color: rgba(255, 68, 68, 0.1);
    border-radius: 4px;
  }
`;

class PriceAlert extends Component {
  constructor(props) {
    super(props);
    this.state = {
      alertType: 'above',
      targetPrice: '',
      alerts: []
    };
  }

  componentDidMount() {
    this.loadAlerts();
  }

  loadAlerts = () => {
    const { coinSymbol } = this.props;
    const savedAlerts = localStorage.getItem('priceAlerts');
    if (savedAlerts) {
      const allAlerts = JSON.parse(savedAlerts);
      const coinAlerts = allAlerts.filter(alert => alert.coinSymbol === coinSymbol);
      this.setState({ alerts: coinAlerts });
    }
  }

  saveAlert = (alert) => {
    const savedAlerts = localStorage.getItem('priceAlerts');
    const allAlerts = savedAlerts ? JSON.parse(savedAlerts) : [];
    allAlerts.push(alert);
    localStorage.setItem('priceAlerts', JSON.stringify(allAlerts));
    this.loadAlerts();
  }

  deleteAlert = (alertId) => {
    const savedAlerts = localStorage.getItem('priceAlerts');
    if (savedAlerts) {
      const allAlerts = JSON.parse(savedAlerts);
      const filteredAlerts = allAlerts.filter(alert => alert.id !== alertId);
      localStorage.setItem('priceAlerts', JSON.stringify(filteredAlerts));
      this.loadAlerts();
      showNotification('success', 'Alert deleted successfully');
    }
  }

  handleSubmit = (e) => {
    e.preventDefault();
    const { coinSymbol, currentPrice } = this.props;
    const { alertType, targetPrice } = this.state;

    if (!targetPrice || isNaN(targetPrice) || Number(targetPrice) <= 0) {
      showNotification('error', 'Please enter a valid target price');
      return;
    }

    const alert = {
      id: Date.now().toString(),
      coinSymbol: coinSymbol.toUpperCase(),
      alertType,
      targetPrice: Number(targetPrice),
      currentPrice: Number(currentPrice),
      createdAt: new Date().toISOString(),
      status: 'active',
      triggered: false
    };

    this.saveAlert(alert);
    this.setState({ targetPrice: '', alertType: 'above' });
    showNotification('success', `Price alert set for ${coinSymbol.toUpperCase()}`);
  }

  onChange = (field, value) => {
    this.setState({ [field]: value });
  }

  render() {
    const { coinSymbol, currentPrice, currency } = this.props;
    const { alertType, targetPrice, alerts } = this.state;
    const string = translationStrings();

    return (
      <AlertWrapper>
        <Title>Price Alerts for {coinSymbol?.toUpperCase()}</Title>
        
        <AlertForm onSubmit={this.handleSubmit}>
          <FormGroup>
            <Label>Alert Type</Label>
            <Select 
              value={alertType} 
              onChange={(e) => this.onChange('alertType', e.target.value)}
            >
              <option value="above">Price goes above</option>
              <option value="below">Price goes below</option>
            </Select>
          </FormGroup>

          <FormGroup>
            <Label>Target Price ({currency || 'USD'})</Label>
            <Input
              type="number"
              step="0.00001"
              min="0"
              value={targetPrice}
              onChange={(e) => this.onChange('targetPrice', e.target.value)}
              placeholder={`Enter target price (Current: ${currentPrice || 0})`}
            />
          </FormGroup>

          <SubmitButton type="submit">
            Set Alert
          </SubmitButton>
        </AlertForm>

        {alerts.length > 0 && (
          <AlertList>
            <Title>Active Alerts</Title>
            {alerts.map(alert => (
              <AlertItem 
                key={alert.id} 
                active={alert.status === 'active'}
                triggered={alert.status === 'triggered'}
              >
                <AlertInfo>
                  <div>
                    <AlertCoin>{alert.coinSymbol}</AlertCoin>
                    <AlertCondition>
                      {alert.alertType === 'above' ? '≥' : '≤'}
                    </AlertCondition>
                    <AlertPrice>
                      {alert.targetPrice.toFixed(6)} {currency || 'USD'}
                    </AlertPrice>
                    <AlertStatus status={alert.status}>
                      {alert.status.toUpperCase()}
                    </AlertStatus>
                  </div>
                  <div style={{ fontSize: '12px', color: '#aaa', marginTop: '5px' }}>
                    Created: {new Date(alert.createdAt).toLocaleDateString()}
                  </div>
                </AlertInfo>
                <DeleteButton onClick={() => this.deleteAlert(alert.id)}>
                  ×
                </DeleteButton>
              </AlertItem>
            ))}
          </AlertList>
        )}
      </AlertWrapper>
    );
  }
}

export default PriceAlert;