'use client';

import React from 'react';
import { Breadcrumbs } from '@/components/affiliate/Breadcrumbs';
import { useRouterStore } from '@/lib/router';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Package,
  Shield,
  Search,
  Heart,
  Users,
  BookOpen,
  Target,
  ExternalLink,
  Twitter,
  Linkedin,
} from 'lucide-react';

export function AboutPage() {
  const goToPage = useRouterStore((s) => s.goToPage);

  return (
    <div className="min-h-screen bg-[#eaeded] dark:bg-gray-900">
      <div className="max-w-5xl mx-auto px-4 py-6">
        <Breadcrumbs items={[{ label: 'About' }]} />

        {/* Hero Section */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm overflow-hidden mb-6">
          <div className="bg-gradient-to-r from-[#131921] to-[#37475a] p-8 md:p-12 text-white">
            <div className="flex items-center gap-3 mb-4">
              <Package className="w-10 h-10 text-[#febd69]" />
              <h1 className="text-3xl md:text-4xl font-bold">About GearGeekz</h1>
            </div>
            <p className="text-lg text-gray-300 max-w-3xl">
              A practical resource for comparing products, understanding key features, and researching gear for everyday life, work, and travel.
            </p>
          </div>
        </div>

        {/* Mission Statement */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 md:p-8 mb-6">
          <div className="flex items-center gap-3 mb-4">
            <Target className="w-6 h-6 text-[#c7511f]" />
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Our Mission</h2>
          </div>
          <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
            At GearGeekz, our goal is to make product research easier. We organize product information, compare published specifications, review available customer feedback, and explain practical trade-offs so readers can decide what best fits their needs.
          </p>
          <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
            Our current content is research-led rather than based on hands-on product testing. We consult manufacturer information, product documentation, published comparisons, and customer feedback where available. We aim to distinguish verified specifications from opinions and to identify where readers should do their own checks.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
            {[
              {
                icon: Search,
                title: 'Research-Driven',
                desc: 'Recommendations informed by product research, published specifications, and available customer feedback.',
              },
              {
                icon: Shield,
                title: 'Editorially Independent',
                desc: 'Affiliate commissions never influence our rankings or recommendations.',
              },
              {
                icon: Heart,
                title: 'Community-Focused',
                desc: 'Built by gear enthusiasts, for gear enthusiasts. Your trust is our priority.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="bg-gray-50 dark:bg-gray-700 rounded-lg p-5 border border-gray-100 dark:border-gray-600"
              >
                <item.icon className="w-8 h-8 text-[#007185] mb-3" />
                <h3 className="font-bold text-gray-900 dark:text-white mb-1">{item.title}</h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Editorial Standards */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 md:p-8 mb-6">
          <div className="flex items-center gap-3 mb-4">
            <Shield className="w-6 h-6 text-emerald-600" />
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Editorial Standards</h2>
          </div>
          <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-6">
            We hold ourselves to the highest editorial standards to ensure our readers can trust
            every recommendation we make. Here are the principles that guide our work:
          </p>

          <div className="space-y-4">
            {[
              {
                title: 'Research-Based Evaluation',
                desc: 'We examine manufacturer specifications, product documentation, independent coverage, and customer feedback. We do not claim to have physically tested products unless a specific article says so.',
              },
              {
                title: 'No Paid Reviews',
                desc: 'We never accept payment in exchange for positive reviews. Manufacturers cannot pay to influence our ratings or rankings.',
              },
              {
                title: 'Full Transparency',
                desc: 'We clearly disclose our affiliate relationships and always identify when a link earns us a commission. No hidden agendas.',
              },
              {
                title: 'Regular Updates',
                desc: 'We aim to revisit articles when product details, availability, or relevant information changes. Update dates should reflect genuine editorial changes.',
              },
              {
                title: 'Balanced Coverage',
                desc: 'We highlight both pros and cons. No product is perfect, and we won\'t pretend otherwise. Our readers deserve the complete picture.',
              },
              {
                title: 'Reader-First Approach',
                desc: 'We write for you, not for manufacturers. Our recommendations are based on what\'s best for our readers, not what generates the most revenue.',
              },
            ].map((item, index) => (
              <React.Fragment key={item.title}>
                <div className="flex gap-4">
                  <div className="w-8 h-8 shrink-0 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-sm">
                    {index + 1}
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-1">{item.title}</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
                {index < 5 && <Separator className="ml-12" />}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="bg-gradient-to-r from-[#131921] to-[#37475a] rounded-lg p-8 text-center text-white">
          <h2 className="text-2xl font-bold mb-3">Have Questions?</h2>
          <p className="text-gray-300 mb-6">
            We&apos;re always happy to help you find the perfect gear for your needs.
          </p>
          <button
            onClick={() => goToPage('contact')}
            className="inline-flex items-center gap-2 bg-[#febd69] hover:bg-[#f3a847] text-[#131921] font-bold px-8 py-3 rounded-lg transition-all hover:shadow-lg"
          >
            Get in Touch
            <ExternalLink size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
