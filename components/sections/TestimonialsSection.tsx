'use client';

import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';

const testimonials = [
  {
    name: 'Sarah Chen',
    role: 'Staff Engineer → Engineering Manager',
    company: 'Google',
    avatar: 'SC',
    color: '#22d3ee',
    quote: 'Career OS identified my leadership trajectory 8 months before I even thought about management. The AI nudges were spot-on — I got promoted 2 years ahead of schedule.',
    stars: 5,
  },
  {
    name: 'Marcus Williams',
    role: 'Data Analyst → Senior Data Scientist',
    company: 'Meta',
    avatar: 'MW',
    color: '#a78bfa',
    quote: 'The Skill Galaxy visualization blew my mind. I could literally see the exact skills I was missing for my dream role. Completed the learning path and got an offer in 4 months.',
    stars: 5,
  },
  {
    name: 'Priya Sharma',
    role: 'PM → Director of Product',
    company: 'Stripe',
    avatar: 'PS',
    color: '#34d399',
    quote: 'Nexus AI knew which companies were about to open headcount before they posted jobs. I was the first applicant. Career OS isn\'t a tool — it\'s an unfair advantage.',
    stars: 5,
  },
  {
    name: 'Jordan Lee',
    role: 'Designer → Head of UX',
    company: 'Figma',
    avatar: 'JL',
    color: '#fbbf24',
    quote: 'The Career Timeline feature showed me exactly what milestones I needed to hit. It was like having a career GPS. I reached a Head of UX position 3 years earlier than my peers.',
    stars: 5,
  },
  {
    name: 'Alex Volkov',
    role: 'Freelancer → Senior PM',
    company: 'Nebula Dynamics',
    avatar: 'AV',
    color: '#f472b6',
    quote: 'Going from freelance to a Senior PM at a top company felt impossible — until Career OS mapped out a concrete 6-month path. The AI interview prep alone was worth 10x the price.',
    stars: 5,
  },
  {
    name: 'Nadia Hassan',
    role: 'Junior Dev → Tech Lead',
    company: 'Shopify',
    avatar: 'NH',
    color: '#fb923c',
    quote: 'I\'ve spent thousands on career coaches with less impact. Career OS gives me real-time, personalized intelligence. My network value tripled in 6 months using the Network Graph.',
    stars: 5,
  },
];

function StarRating({ count }: { count: number }) {
  return (
    <div className="flex gap-1">
      {Array.from({ length: count }).map((_, i) => (
        <svg key={i} className="w-4 h-4 text-amber-400" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
        </svg>
      ))}
    </div>
  );
}

export default function TestimonialsSection() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-100px' });

  return (
    <section ref={ref} className="relative py-32 overflow-hidden bg-space" aria-label="Testimonials section">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_40%_at_50%_80%,rgba(139,92,246,0.06),transparent)]" />

      <div className="max-w-7xl mx-auto px-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7 }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 glass rounded-full px-4 py-1.5 mb-6 border border-violet-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-violet-400" />
            <span className="text-xs text-violet-300 font-medium uppercase tracking-wider">Success Stories</span>
          </div>
          <h2 className="section-title font-display text-white mb-4">
            Careers{' '}
            <span className="text-gradient-violet">Transformed</span>
          </h2>
          <p className="text-slate-400 text-lg max-w-xl mx-auto">
            Join 50,000+ professionals who used Career OS to reach their next level faster.
          </p>
        </motion.div>

        {/* Testimonial Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {testimonials.map((t, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 40 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, delay: 0.1 + i * 0.1 }}
              whileHover={{ y: -6 }}
              className="glass-card rounded-2xl p-6 relative overflow-hidden group"
            >
              {/* Top accent line */}
              <div className="absolute top-0 left-0 right-0 h-0.5" style={{ background: `linear-gradient(90deg, transparent, ${t.color}, transparent)` }} />

              <div className="flex items-start gap-4 mb-5">
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center font-bold text-sm text-white flex-shrink-0"
                  style={{ background: `linear-gradient(135deg, ${t.color}40, ${t.color}20)`, border: `1px solid ${t.color}40` }}
                >
                  {t.avatar}
                </div>
                <div>
                  <div className="font-semibold text-white text-sm">{t.name}</div>
                  <div className="text-xs text-slate-400">{t.role}</div>
                  <div className="text-xs font-medium mt-0.5" style={{ color: t.color }}>{t.company}</div>
                </div>
              </div>

              <StarRating count={t.stars} />

              <blockquote className="mt-4">
                <p className="text-slate-300 text-sm leading-relaxed italic">
                  &ldquo;{t.quote}&rdquo;
                </p>
                <cite className="not-italic block mt-2 text-xs text-slate-500">
                  — {t.name}, <span style={{ color: t.color }}>{t.company}</span>
                </cite>
              </blockquote>
            </motion.div>
          ))}
        </div>

        {/* Social proof bar */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7, delay: 0.8 }}
          className="mt-16 glass-card rounded-2xl p-8 text-center"
        >
          <div className="flex flex-wrap justify-center gap-6 sm:gap-12">
            {[
              { value: '50,000+', label: 'Active Professionals' },
              { value: '94%', label: 'Reach Target Role Faster' },
              { value: '3.2×', label: 'Average Salary Increase' },
              { value: '4.9/5', label: 'User Rating' },
            ].map((stat, i) => (
              <div key={i} className="text-center">
                <div className="font-display font-bold text-3xl text-gradient-cyan mb-1">{stat.value}</div>
                <div className="text-sm text-slate-400">{stat.label}</div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
