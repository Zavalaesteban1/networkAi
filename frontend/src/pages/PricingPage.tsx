import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_URL } from '../config';
import { FaCheck, FaRocket, FaUsers, FaStar } from 'react-icons/fa';

interface PricingTier {
  name: string;
  price: number;
  tier: string;
  features: string[];
  maxVms: number;
  maxCommands: string;
  popular?: boolean;
  icon: React.ReactNode;
}

const pricingTiers: PricingTier[] = [
  {
    name: 'Free',
    price: 0,
    tier: 'free',
    maxVms: 1,
    maxCommands: '50/month',
    icon: <FaStar className="text-3xl" />,
    features: [
      '1 VM Only',
      '50 Commands per Month',
      'Command History',
      'Basic Support'
    ]
  },
  {
    name: 'Pro',
    price: 49,
    tier: 'pro',
    maxVms: 10,
    maxCommands: 'Unlimited',
    popular: true,
    icon: <FaRocket className="text-3xl" />,
    features: [
      'Up to 10 VMs',
      'Unlimited Commands',
      'Full Command History',
      'Email Support',
      'Priority Processing',
      'Advanced AI Features'
    ]
  },
  {
    name: 'Team',
    price: 149,
    tier: 'team',
    maxVms: 50,
    maxCommands: 'Unlimited',
    icon: <FaUsers className="text-3xl" />,
    features: [
      'Up to 50 VMs',
      'Unlimited Commands',
      'Team Collaboration',
      'Shared Chat History',
      'Slack Integration',
      'Priority Support',
      'Custom Integrations',
      'Dedicated Account Manager'
    ]
  }
];

const PricingPage: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState<string | null>(null);
  const [currentTier, setCurrentTier] = useState<string>('free');

  useEffect(() => {
    // Fetch current subscription
    const fetchSubscription = async () => {
      const token = localStorage.getItem('token');
      if (!token) return;

      try {
        const response = await fetch(`${API_URL}/subscription`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        if (response.ok) {
          const data = await response.json();
          setCurrentTier(data.tier);
        }
      } catch (error) {
        console.error('Error fetching subscription:', error);
      }
    };

    fetchSubscription();
  }, []);

  const handleSubscribe = async (tier: string) => {
    const token = localStorage.getItem('token');
    
    if (!token) {
      // Not logged in, redirect to signup
      navigate('/signup');
      return;
    }

    if (tier === 'free') {
      // Can't downgrade to free from here
      return;
    }

    setLoading(tier);

    try {
      const response = await fetch(`${API_URL}/subscription/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ tier })
      });

      if (!response.ok) {
        throw new Error('Failed to create checkout session');
      }

      const data = await response.json();
      
      // Redirect to Stripe Checkout
      window.location.href = data.url;
    } catch (error) {
      console.error('Error creating checkout session:', error);
      alert('Failed to start checkout. Please try again.');
      setLoading(null);
    }
  };

  return (
    <div className="text-white p-8">
      {/* Header */}
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-green-400 to-blue-500 bg-clip-text text-transparent">
            Choose Your Plan
          </h1>
          <p className="text-xl text-gray-400">
            Scale your infrastructure management with powerful AI
          </p>
        </div>

        {/* Pricing Cards */}
        <div className="grid md:grid-cols-3 gap-8 mb-16">
          {pricingTiers.map((tier) => (
            <div
              key={tier.tier}
              className={`relative rounded-2xl p-8 ${
                tier.popular
                  ? 'bg-gradient-to-br from-green-900/30 to-blue-900/30 border-2 border-green-500'
                  : 'bg-gray-900 border border-gray-800'
              } transition-all duration-300 hover:scale-105`}
            >
              {tier.popular && (
                <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                  <span className="bg-gradient-to-r from-green-500 to-blue-500 text-white px-6 py-1 rounded-full text-sm font-bold">
                    MOST POPULAR
                  </span>
                </div>
              )}

              <div className="text-center mb-6">
                <div className="flex justify-center mb-4 text-green-500">
                  {tier.icon}
                </div>
                <h3 className="text-2xl font-bold mb-2">{tier.name}</h3>
                <div className="mb-4">
                  <span className="text-5xl font-bold">${tier.price}</span>
                  {tier.price > 0 && <span className="text-gray-400">/month</span>}
                </div>
                <div className="text-sm text-gray-400 space-y-1">
                  <p>{tier.maxVms} VMs</p>
                  <p>{tier.maxCommands}</p>
                </div>
              </div>

              <ul className="space-y-4 mb-8">
                {tier.features.map((feature, index) => (
                  <li key={index} className="flex items-start">
                    <FaCheck className="text-green-500 mt-1 mr-3 flex-shrink-0" />
                    <span className="text-gray-300">{feature}</span>
                  </li>
                ))}
              </ul>

              <button
                onClick={() => handleSubscribe(tier.tier)}
                disabled={loading === tier.tier || currentTier === tier.tier || tier.tier === 'free'}
                className={`w-full py-3 px-6 rounded-lg font-bold transition-all ${
                  currentTier === tier.tier
                    ? 'bg-gray-700 text-gray-400 cursor-not-allowed'
                    : tier.tier === 'free'
                    ? 'bg-gray-800 text-gray-400 cursor-not-allowed'
                    : tier.popular
                    ? 'bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-600 hover:to-blue-600 text-white'
                    : 'bg-gray-800 hover:bg-gray-700 text-white'
                }`}
              >
                {loading === tier.tier ? (
                  'Loading...'
                ) : currentTier === tier.tier ? (
                  'Current Plan'
                ) : tier.tier === 'free' ? (
                  'Free Forever'
                ) : (
                  `Upgrade to ${tier.name}`
                )}
              </button>
            </div>
          ))}
        </div>

        {/* FAQ Section */}
        <div className="max-w-3xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-8">Frequently Asked Questions</h2>
          <div className="space-y-6">
            <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
              <h3 className="text-xl font-bold mb-2 text-green-400">Can I upgrade or downgrade anytime?</h3>
              <p className="text-gray-400">
                Yes! You can upgrade your plan at any time. Downgrades take effect at the end of your current billing period.
              </p>
            </div>
            
            <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
              <h3 className="text-xl font-bold mb-2 text-green-400">What payment methods do you accept?</h3>
              <p className="text-gray-400">
                We accept all major credit cards through our secure Stripe payment processing.
              </p>
            </div>
            
            <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
              <h3 className="text-xl font-bold mb-2 text-green-400">What happens if I hit my command limit?</h3>
              <p className="text-gray-400">
                On the Free plan, you'll need to wait until the next month or upgrade to continue. Pro and Team plans have unlimited commands.
              </p>
            </div>
            
            <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
              <h3 className="text-xl font-bold mb-2 text-green-400">Is there a trial period?</h3>
              <p className="text-gray-400">
                The Free plan is perfect for trying out our service. No credit card required to start!
              </p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default PricingPage;

