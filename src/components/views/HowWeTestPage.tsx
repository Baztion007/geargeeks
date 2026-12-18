'use client';

import React from 'react';
import { Breadcrumbs } from '@/components/affiliate/Breadcrumbs';
import { EditorialIndependence } from '@/components/affiliate/Disclosure';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
  Microscope,
  GitCompare,
  ListChecks,
  Gauge,
  BadgeDollarSign,
  Wrench,
  UserCheck,
  ShieldCheck,
  BookOpen,
  Package,
  Award,
  Timer,
  Battery,
  Ruler,
  Thermometer,
} from 'lucide-react';

export function HowWeTestPage() {
  return (
    <div className="min-h-screen bg-[#eaeded] dark:bg-gray-900">
      <div className="max-w-5xl mx-auto px-4 py-6">
        <Breadcrumbs items={[{ label: 'How We Research' }]} />

        {/* Header */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm overflow-hidden mb-6">
          <div className="bg-gradient-to-r from-[#131921] to-[#37475a] p-8 md:p-12 text-white">
            <div className="flex items-center gap-3 mb-4">
              <Microscope className="w-10 h-10 text-[#febd69]" />
              <h1 className="text-3xl md:text-4xl font-bold">How We Research Products</h1>
            </div>
            <p className="text-lg text-gray-300 max-w-3xl">
              A transparent explanation of how we research products using published specifications, manufacturer documentation, independent coverage, and customer feedback.
            </p>
          </div>
        </div>

        {/* Trust Banner */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 mb-6 border-l-4 border-emerald-500">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-bold text-gray-900 dark:text-white mb-1">Our Research Approach</h3>
              <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
                GearGeekz currently uses desk research rather than hands-on product testing. We review manufacturer specifications and documentation, compare products using consistent criteria, and assess publicly available customer feedback. We do not claim to have purchased or physically tested a product unless the individual article explicitly documents that work.
              </p>
            </div>
          </div>
        </div>

        {/* Research Process */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 md:p-8 mb-6">
          <div className="flex items-center gap-3 mb-4">
            <BookOpen className="w-6 h-6 text-[#c7511f]" />
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Research Process</h2>
          </div>
          <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-6">
            Before we even unbox a product, we invest significant time in research to understand
            the landscape and set fair expectations.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            {[
              {
                icon: BookOpen,
                title: 'Market Research',
                desc: 'We study the product category, identify the leading competitors, and understand what features and specifications matter most to consumers.',
              },
              {
                icon: UserCheck,
                title: 'User Feedback Analysis',
                desc: 'We examine publicly available customer reviews, forum discussions, and community feedback. These sources are third-party opinions and are not independently verified by GearGeekz.',
              },
              {
                icon: Microscope,
                title: 'Technical Deep-Dive',
                desc: 'We review manufacturer specifications, technical documentation, and compare design choices against industry best practices.',
              },
            ].map((item) => (
              <Card key={item.title} className="border border-gray-200 dark:border-gray-700">
                <CardContent className="p-5">
                  <item.icon className="w-8 h-8 text-[#007185] mb-3" />
                  <h3 className="font-bold text-gray-900 dark:text-white mb-2">{item.title}</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{item.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="space-y-4">
            {[
              'We compile a list of the most important features and performance metrics for the product category.',
              'We establish baseline expectations based on product positioning and intended audience.',
              'We identify potential design compromises or trade-offs based on the product\'s specifications.',
              'We create a consistent research checklist for each product category.',
            ].map((item, index) => (
              <div key={index} className="flex gap-3">
                <div className="w-6 h-6 shrink-0 rounded-full bg-[#131921] text-[#febd69] flex items-center justify-center text-xs font-bold mt-0.5">
                  {index + 1}
                </div>
                <p className="text-gray-700 dark:text-gray-300 leading-relaxed">{item}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Product Comparison Framework */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 md:p-8 mb-6">
          <div className="flex items-center gap-3 mb-4">
            <GitCompare className="w-6 h-6 text-[#c7511f]" />
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Product Comparison Framework</h2>
          </div>
          <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-6">
            No product exists in a vacuum. We evaluate every product against its direct competitors
            to give you the most useful comparisons possible.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              {
                title: 'Side-by-Side Research',
                desc: 'We compare published specifications, features, warranties, and recurring customer feedback across competing products. This is a desk-research comparison, not a physical test.',
                icon: GitCompare,
              },
              {
                title: 'Category-Tier Grouping',
                desc: 'We compare products within the same category and tier. A budget option is evaluated against other budget options, not against premium alternatives.',
                icon: BadgeDollarSign,
              },
              {
                title: 'Category Benchmarks',
                desc: 'We maintain category benchmarks that every product is measured against. These represent the minimum acceptable performance for the category.',
                icon: Gauge,
              },
              {
                title: 'Cross-Category Context',
                desc: 'When relevant, we provide cross-category context — explaining when a product from another category might be a better choice for specific needs.',
                icon: Package,
              },
            ].map((item) => (
              <div
                key={item.title}
                className="bg-gray-50 dark:bg-gray-700 rounded-lg p-5 border border-gray-100 dark:border-gray-600 flex items-start gap-4"
              >
                <div className="w-10 h-10 shrink-0 rounded-lg bg-[#131921] text-[#febd69] flex items-center justify-center">
                  <item.icon size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-white mb-1">{item.title}</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Evaluation Criteria */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 md:p-8 mb-6">
          <div className="flex items-center gap-3 mb-4">
            <ListChecks className="w-6 h-6 text-[#c7511f]" />
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Evaluation Criteria</h2>
          </div>
          <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-6">
            Our research goes beyond headline claims. We examine the factors that matter
            in daily use.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              {
                icon: Battery,
                title: 'Battery & Power',
                desc: 'For electronics and gadgets, we measure real-world battery life against manufacturer claims, charging speed, and power efficiency.',
              },
              {
                icon: Ruler,
                title: 'Build & Dimensions',
                desc: 'We measure actual dimensions and weight (not just listed specs) and evaluate materials, construction quality, and how the product feels in hand.',
              },
              {
                icon: Timer,
                title: 'Speed & Efficiency',
                desc: 'We time real-world operations — how fast does it charge? How quick is setup? How does the product fit into a busy daily routine?',
              },
              {
                icon: Wrench,
                title: 'Maintenance & Durability',
                desc: 'We look for published information about cleaning, maintenance, durability, and recurring owner-reported issues. We do not independently verify long-term wear.',
              },
              {
                icon: Thermometer,
                title: 'Environmental Resilience',
                desc: 'For outdoor and travel gear, we check published water-resistance ratings, temperature specifications, and documented use limitations.',
              },
              {
                icon: UserCheck,
                title: 'Beginner Friendliness',
                desc: 'We review setup instructions, product documentation, and customer feedback to identify usability strengths and common friction points.',
              },
            ].map((item) => (
              <Card key={item.title} className="border border-gray-200 dark:border-gray-700">
                <CardContent className="p-5">
                  <item.icon className="w-8 h-8 text-[#007185] mb-3" />
                  <h3 className="font-bold text-gray-900 dark:text-white mb-2">{item.title}</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{item.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Performance Scoring */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 md:p-8 mb-6">
          <div className="flex items-center gap-3 mb-4">
            <Gauge className="w-6 h-6 text-[#c7511f]" />
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Performance Scoring</h2>
          </div>
          <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-6">
            Our performance score is the heart of every review. It reflects how well a product
            delivers on its primary promise.
          </p>

          <div className="space-y-4 mb-6">
            {[
              {
                range: '4.5 – 5.0',
                label: 'Outstanding',
                desc: 'Exceptional performance that sets the standard in its category. Few or no compromises.',
                color: 'bg-emerald-500',
              },
              {
                range: '4.0 – 4.4',
                label: 'Excellent',
                desc: 'Very strong performance with minor shortcomings. Easy to recommend.',
                color: 'bg-emerald-400',
              },
              {
                range: '3.5 – 3.9',
                label: 'Good',
                desc: 'Solid performance with noticeable trade-offs. Best for specific use cases or priorities.',
                color: 'bg-amber-400',
              },
              {
                range: '3.0 – 3.4',
                label: 'Average',
                desc: 'Adequate performance but outperformed by competitors. Consider alternatives first.',
                color: 'bg-orange-400',
              },
              {
                range: 'Below 3.0',
                label: 'Below Average',
                desc: 'Significant issues that affect the core experience. We generally do not recommend products in this range.',
                color: 'bg-red-400',
              },
            ].map((item) => (
              <div key={item.range} className="flex items-center gap-4">
                <div className={`w-3 h-3 shrink-0 rounded-full ${item.color}`} />
                <span className="font-mono font-bold text-gray-900 dark:text-white w-24">{item.range}</span>
                <span className="font-semibold text-gray-700 dark:text-gray-300 w-28">{item.label}</span>
                <span className="text-sm text-gray-600 dark:text-gray-400">{item.desc}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Value-for-Money Scoring */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 md:p-8 mb-6">
          <div className="flex items-center gap-3 mb-4">
            <BadgeDollarSign className="w-6 h-6 text-[#c7511f]" />
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Value-for-Money Scoring</h2>
          </div>
          <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-6">
            A premium product with outstanding performance isn&apos;t always the best recommendation.
            Our value score considers what you get relative to the competition.
          </p>

          <div className="space-y-4">
            {[
              'We compare each product against the best available alternative in its category and tier.',
              'Products that deliver 90% of the performance at a lower price point score higher on value.',
              'We factor in long-term costs: replacement parts, maintenance, and energy consumption where applicable.',
              'We clearly state when spending more gets you meaningfully better results and when it doesn\'t.',
            ].map((item, index) => (
              <div key={index} className="flex gap-3">
                <div className="w-6 h-6 shrink-0 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-bold mt-0.5">
                  {index + 1}
                </div>
                <p className="text-gray-700 dark:text-gray-300 leading-relaxed">{item}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Durability Considerations */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 md:p-8 mb-6">
          <div className="flex items-center gap-3 mb-4">
            <Wrench className="w-6 h-6 text-[#c7511f]" />
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Durability Considerations</h2>
          </div>
          <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-6">
            Quality gear is an investment. We evaluate long-term durability and reliability
            to help you choose products that last.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              {
                title: 'Material Quality',
                desc: 'We assess the quality of materials used — metal vs. plastic, fabric durability, rubber quality, and overall construction heft.',
              },
              {
                title: 'Durability Research',
                desc: 'We look for warranty terms, materials information, manufacturer durability claims, and recurring customer reports about wear or mechanical issues.',
              },
              {
                title: 'Parts Availability',
                desc: 'We check whether replacement parts are readily available and reasonably priced. A product that can be repaired is better than one that must be replaced.',
              },
              {
                title: 'Warranty Coverage',
                desc: 'We evaluate warranty terms and the manufacturer\'s reputation for honoring them. Longer warranties and responsive customer service factor into our assessment.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="bg-gray-50 dark:bg-gray-700 rounded-lg p-5 border border-gray-100 dark:border-gray-600"
              >
                <h3 className="font-bold text-gray-900 dark:text-white mb-2">{item.title}</h3>
                <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* User Experience Considerations */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 md:p-8 mb-6">
          <div className="flex items-center gap-3 mb-4">
            <UserCheck className="w-6 h-6 text-[#c7511f]" />
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">User Experience Considerations</h2>
          </div>
          <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-6">
            Great specs don&apos;t matter if a product is frustrating to use. Our UX evaluation
            covers the full ownership experience.
          </p>

          <div className="space-y-6">
            {[
              {
                title: 'Setup & First Use',
                desc: 'How easy is it to go from unboxing to first use? We evaluate the out-of-box experience, including instruction quality, initial configuration, and any required assembly.',
              },
              {
                title: 'Daily Routine',
                desc: 'What\'s it like to use this product every day? We assess workflow efficiency, ergonomics, noise levels, and how the product fits into a realistic daily routine.',
              },
              {
                title: 'Cleaning & Maintenance',
                desc: 'Cleaning and maintenance are crucial aspects of ownership. We evaluate how easy each product is to maintain, how often maintenance is required, and what tools are needed.',
              },
              {
                title: 'Learning Curve',
                desc: 'Some products require significant skill to get the best results. We document the learning process and assess how quickly a beginner can achieve consistent, good results.',
              },
              {
                title: 'Storage & Footprint',
                desc: 'Space matters. We measure actual dimensions (not just listed specs) and evaluate how easily the product can be stored or transported when not in use.',
              },
            ].map((item, index) => (
              <div key={item.title}>
                <div className="flex gap-4">
                  <div className="w-8 h-8 shrink-0 rounded-full bg-[#007185] text-white flex items-center justify-center font-bold text-sm">
                    {index + 1}
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-1">{item.title}</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
                {index < 4 && <Separator className="ml-12 my-4" />}
              </div>
            ))}
          </div>
        </div>

        {/* Editorial Independence */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 md:p-8 mb-6">
          <div className="flex items-center gap-3 mb-4">
            <Award className="w-6 h-6 text-emerald-600" />
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Our Research Standards</h2>
          </div>
          <EditorialIndependence />
          <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                number: 'Source-led',
                label: 'Research Method',
              },
              {
                number: '6',
                label: 'Rating Categories',
              },
              {
                number: 'Clear',
                label: 'Affiliate Disclosures',
              },
            ].map((item) => (
              <div
                key={item.label}
                className="text-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-100 dark:border-gray-600"
              >
                <div className="text-3xl font-bold text-[#131921] dark:text-white mb-1">{item.number}</div>
                <div className="text-sm text-gray-600 dark:text-gray-400">{item.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
