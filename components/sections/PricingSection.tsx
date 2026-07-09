'use client';

import { useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';

const plans = [
  {
    name: 'Explorer',
    price: { monthly: 0, yearly: 0 },
    desc: 'Start mapping your career universe',
    color: '#64748b',
    features: [
      'Basic skill mapping (50 skills)',
      'Career timeline view',
      'Job match alerts (5/mo)',
      'Community access',
      'Basic AI suggestions',
    ],
    cta: 'Get Started Free',
    highlight: false,
  },
  {
    name: 'Navigator',
    price: { monthly: 49, yearly: 39 },
    desc: 'Full AI guidance for ambitious pros',
    color: '#06b6d4',
    features: [
      'Full skill galaxy (500+ skills)',
      'Nexus AI — unlimited queries',
      'Unlimited job matching',
      'Application Autopilot',
      'Interview preparation AI',
      'Salary intelligence',
      'Network graph & warm intros',
      'Learning path curation',
    ],
    cta: 'Start 14-Day Trial',
    highlight: true,
    badge: 'Most Popular',
  },
  {
    name: 'Orbit',
    price: { monthly: 149, yearly: 119 },
    desc: 'For executives & elite professionals',
    color: '#a78bfa',
    features: [
      'Everything in Navigator',
      'Executive career concierge',
      'Board & advisory matching',
      'Compensation negotiation AI',
      'M&A & startup intelligence',
      '1-on-1 career strategy calls',
      'Priority Nexus AI access',
      'Custom integrations & API',
    ],
    cta: 'Book a Demo',
    highlight: false,
  },
];

export default function PricingSection() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-100px' });
  const [yearly, setYearly] = useState(true);

  return (
    <section ref={ref} id="pricing" className="relative py-32 overflow-hidden bg-space">
      <div className="absolute inset-0 grid-lines opacity-20" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_50%,rgba(6,182,212,0.04),transparent)]" />

      <div className="max-w-7xl mx-auto px-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7 }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center gap-2 glass rounded-full px-4 py-1.5 mb-6 border border-cyan-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
            <span className="text-xs text-cyan-300 font-medium uppercase tracking-wider">Pricing</span>
          </div>
          <h2 className="section-title font-display text-white mb-4">
            Invest in Your{' '}
            <span className="text-gradient-cyan">Future</span>
          </h2>
          <p className="text-slate-400 text-lg max-w-lg mx-auto mb-8">
            Every plan pays for itself with a single salary negotiation win.
          </p>

          {/* Toggle */}
          <div className="inline-flex items-center gap-3 glass rounded-full px-5 py-2.5 border border-white/10" role="group" aria-label="Billing period">
            <span className={`text-sm font-medium transition-colors ${!yearly ? 'text-white' : 'text-slate-500'}`} id="billing-monthly">Monthly</span>
            <button
              onClick={() => setYearly(!yearly)}
              className={`relative w-12 h-6 rounded-full transition-all duration-300 ${yearly ? 'bg-cyan-500' : 'bg-white/10'}`}
              aria-pressed={yearly}
              aria-label={yearly ? 'Switch to monthly billing' : 'Switch to annual billing'}
            >
              <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform duration-300 ${yearly ? 'translate-x-7' : 'translate-x-1'}`} />
            </button>
            <span className={`text-sm font-medium transition-colors ${yearly ? 'text-white' : 'text-slate-500'}`} id="billing-yearly">Annual</span>
            <span className="text-xs text-green-400 font-medium glass rounded-full px-2.5 py-0.5">Save 20%</span>
          </div>
        </motion.div>

        {/* Plans */}
        <div className="grid md:grid-cols-3 gap-6 items-stretch">
          {plans.map((plan, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 45 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.85, delay: i * 0.1, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -8 }}
              className={`relative rounded-2xl p-8 flex flex-col ${
                plan.highlight
                  ? 'glass-card'
                  : 'glass-card'
              }`}
              style={{
                boxShadow: plan.highlight
                  ? `0 40px 80px rgba(0,0,0,0.6), 0 0 0 1px ${plan.color}40, 0 0 60px ${plan.color}10`
                  : '0 25px 50px rgba(0,0,0,0.4)',
              }}
            >
              {/* Popular badge */}
              {plan.badge && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full text-xs font-bold text-white"
                  style={{ background: `linear-gradient(135deg, ${plan.color}, #8b5cf6)` }}>
                  {plan.badge}
                </div>
              )}

              {/* Top accent */}
              {plan.highlight && (
                <div className="absolute top-0 left-4 right-4 h-px" style={{ background: `linear-gradient(90deg, transparent, ${plan.color}, transparent)` }} />
              )}

              <div className="mb-6">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: plan.color, boxShadow: `0 0 8px ${plan.color}` }} />
                  <span className="font-display font-bold text-white text-lg">{plan.name}</span>
                </div>
                <p className="text-sm text-slate-400">{plan.desc}</p>
              </div>

              {/* Price */}
              <div className="mb-8">
                <div className="flex items-end gap-2">
                  <span className="text-4xl font-display font-bold text-white">
                    ${yearly ? plan.price.yearly : plan.price.monthly}
                  </span>
                  {(plan.price.monthly > 0) && (
                    <span className="text-slate-400 text-sm mb-1.5">/month</span>
                  )}
                  {plan.price.monthly === 0 && (
                    <span className="text-slate-400 text-sm mb-1.5">forever</span>
                  )}
                </div>
                {yearly && plan.price.monthly > 0 && (
                  <div className="text-xs text-slate-500 mt-1">Billed annually</div>
                )}
              </div>

              {/* Features */}
              <ul className="space-y-3 flex-1 mb-8">
                {plan.features.map((feat, j) => (
                  <li key={j} className="flex items-start gap-3 text-sm">
                    <svg className="w-4 h-4 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" style={{ color: plan.color }}>
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                    <span className="text-slate-300">{feat}</span>
                  </li>
                ))}
              </ul>

              {/* CTA */}
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className={`w-full py-3.5 rounded-xl font-semibold text-sm transition-all duration-300 ${
                  plan.highlight
                    ? 'text-white'
                    : 'glass border border-white/10 text-white hover:border-white/20'
                }`}
                style={plan.highlight ? {
                  background: `linear-gradient(135deg, ${plan.color}, #8b5cf6)`,
                  boxShadow: `0 0 30px ${plan.color}40`,
                } : {}}
              >
                {plan.cta}
              </motion.button>
            </motion.div>
          ))}
        </div>

        {/* Enterprise */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ delay: 0.8, duration: 0.6 }}
          className="mt-10 glass-card rounded-2xl p-8 flex flex-col md:flex-row items-center justify-between gap-6"
        >
          <div>
            <div className="font-display font-bold text-white text-xl mb-1">Enterprise & Teams</div>
            <div className="text-slate-400 text-sm">Custom deployment for teams of 10+. SSO, analytics, admin controls, and SLA.</div>
          </div>
          <motion.button
            whileHover={{ scale: 1.03, y: -2 }}
            whileTap={{ scale: 0.97 }}
            className="btn-secondary px-8 py-3.5 rounded-xl font-semibold text-sm whitespace-nowrap"
          >
            Contact Sales
          </motion.button>
        </motion.div>
      </div>
    </section>
  );
}
