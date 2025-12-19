"use client";

// Architected by Ayman Dakir (aymandakir) – 2025-12
// SQUARESPACE-INSPIRED LANDING PAGE - Clean, organized, responsive

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform, useInView } from "framer-motion";

export default function LandingPage() {
  const [stats, setStats] = useState({ leads: 0, deals: 0, conversion: 0 });
  const { scrollY } = useScroll();
  const navY = useTransform(scrollY, [0, 100], [0, -8]);
  const heroRef = useRef(null);
  const heroInView = useInView(heroRef, { once: true, margin: "-100px" });

  useEffect(() => {
    // Animate stats counter
    const animateStats = () => {
      let leads = 0;
      const targetLeads = 247;
      const interval = setInterval(() => {
        leads += Math.ceil(targetLeads / 50);
        if (leads >= targetLeads) {
          leads = targetLeads;
          clearInterval(interval);
        }
        setStats({ leads, deals: 1247, conversion: 34 });
      }, 30);
    };
    animateStats();
  }, []);

  return (
    <div className="min-h-screen bg-[#000000] text-[#FFFFFF]">
      {/* Navbar - Fixed */}
      <motion.nav
        style={{
          y: navY,
          paddingTop: "max(0px, env(safe-area-inset-top))",
        } as React.CSSProperties & { y: any }}
        className="fixed top-0 z-50 w-full bg-[#000000]/80 backdrop-blur-md border-b border-[rgba(255,255,255,0.1)]"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-14 sm:h-16 items-center justify-between">
            <span className="text-lg font-semibold tracking-tight">Enterprise CRM</span>
            <Link
              href="/dashboard"
              className="text-sm font-medium text-[#FFFFFF] transition-opacity hover:opacity-70 px-4 py-2 rounded-lg hover:bg-[rgba(255,255,255,0.1)]"
            >
              View Dashboard →
            </Link>
          </div>
        </div>
      </motion.nav>

      {/* Hero Section */}
      <section
        ref={heroRef}
        className="relative min-h-screen flex items-center justify-center pt-24 sm:pt-32 pb-16 sm:pb-20 px-4 sm:px-6 lg:px-8"
      >
        <div className="mx-auto max-w-5xl text-center">
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={heroInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
            transition={{ duration: 0.8, ease: [0.25, 0.1, 0.25, 1] }}
            className="text-[clamp(3rem,8vw,5.5rem)] font-semibold tracking-[-0.02em] leading-[1.1] mb-6"
          >
            The leader in CRM software
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={heroInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
            transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
            className="text-[clamp(1.125rem,2vw,1.5rem)] font-normal leading-[1.6] text-[rgba(255,255,255,0.8)] mb-12 max-w-2xl mx-auto"
          >
            AI-Powered Sales Intelligence for Modern Teams. Transform your sales pipeline with real-time collaboration, intelligent lead scoring, and powerful analytics.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={heroInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
            transition={{ duration: 0.8, delay: 0.4, ease: "easeOut" }}
            className="flex flex-col sm:flex-row gap-4 justify-center items-center"
          >
            <Link
              href="/dashboard"
              className="group relative inline-flex items-center justify-center rounded-full bg-[#FFFFFF] px-8 py-4 text-base font-medium text-[#000000] transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_rgba(255,255,255,0.3)] min-w-[200px]"
            >
              <span>Get Started</span>
              <motion.span
                className="ml-2"
                animate={{ x: [0, 4, 0] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              >
                →
              </motion.span>
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center rounded-full border-2 border-[rgba(255,255,255,0.3)] bg-transparent px-8 py-4 text-base font-medium text-[#FFFFFF] transition-all duration-300 hover:bg-[rgba(255,255,255,0.1)] hover:border-[rgba(255,255,255,0.5)] min-w-[200px]"
            >
              View Dashboard
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-12 sm:py-20 md:py-32 px-4 sm:px-6 lg:px-8 bg-[rgba(255,255,255,0.02)]">
        <div className="mx-auto max-w-7xl">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 sm:gap-12 md:gap-20">
            {[
              { value: `${stats.leads}+`, label: "Active Leads", sublabel: "Tracked in real-time" },
              { value: `${stats.conversion}%`, label: "Conversion Rate", sublabel: "Industry leading" },
              { value: `${stats.deals}+`, label: "Closed Deals", sublabel: "This quarter" },
            ].map((stat, index) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{
                  duration: 0.6,
                  delay: index * 0.15,
                  ease: [0.25, 0.1, 0.25, 1],
                }}
                className="text-center"
              >
                <div className="text-[clamp(2.5rem,5vw,4rem)] font-semibold tracking-tight mb-2">
                  {stat.value}
                </div>
                <div className="text-xl font-medium mb-1">{stat.label}</div>
                <div className="text-sm text-[rgba(255,255,255,0.6)]">{stat.sublabel}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-12 sm:py-20 md:py-32 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <h2 className="text-[clamp(2rem,4vw,3rem)] font-semibold tracking-tight mb-4">
              Everything you need to grow
            </h2>
            <p className="text-lg text-[rgba(255,255,255,0.7)] max-w-2xl mx-auto">
              Powerful features designed to help you manage your sales pipeline and close more deals.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
            {[
              {
                title: "AI Lead Scoring",
                description: "GPT-4o scores leads 0-100. Prioritize high-value prospects instantly with intelligent automation.",
                icon: "🤖",
              },
              {
                title: "Real-Time Pipeline",
                description: "Drag-and-drop Kanban board. Team updates sync instantly across all devices and workspaces.",
                icon: "📊",
              },
              {
                title: "Sales Analytics",
                description: "Conversion rates, velocity, win rates. Make data-driven decisions with comprehensive insights.",
                icon: "📈",
              },
              {
                title: "Team Collaboration",
                description: "Multi-tenant workspaces with role-based access control. Work together seamlessly.",
                icon: "👥",
              },
              {
                title: "Custom Workflows",
                description: "Automate sales processes with custom stages, fields, and automated actions.",
                icon: "⚙️",
              },
              {
                title: "API Integration",
                description: "RESTful API and webhooks. Integrate with your existing tools and workflows.",
                icon: "🔌",
              },
            ].map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{
                  duration: 0.5,
                  delay: index * 0.1,
                  ease: [0.25, 0.1, 0.25, 1],
                }}
                whileHover={{
                  y: -8,
                  transition: { duration: 0.3 },
                }}
                className="group rounded-2xl border border-[rgba(255,255,255,0.1)] bg-[rgba(255,255,255,0.05)] backdrop-blur-sm p-8 transition-all duration-300 hover:bg-[rgba(255,255,255,0.08)] hover:border-[rgba(255,255,255,0.2)]"
              >
                <div className="text-4xl mb-4">{feature.icon}</div>
                <h3 className="text-xl font-semibold mb-3">{feature.title}</h3>
                <p className="text-[rgba(255,255,255,0.7)] leading-relaxed">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section - Fixed */}
      <section className="py-20 md:py-32 px-6 lg:px-8 bg-[rgba(255,255,255,0.02)]">
        <div className="mx-auto max-w-7xl">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <h2 className="text-[clamp(2rem,4vw,3rem)] font-semibold tracking-tight mb-4">
              Simple, transparent pricing
            </h2>
            <p className="text-lg text-[rgba(255,255,255,0.7)] max-w-2xl mx-auto">
              Choose the plan that fits your team. All plans include core features.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                name: "Free",
                price: "$0",
                period: "forever",
                details: ["1 seat", "50 deals", "Basic analytics", "Email support"],
                featured: false,
              },
              {
                name: "Starter",
                price: "$29",
                period: "per month",
                details: ["5 seats", "500 deals", "Advanced analytics", "Priority support"],
                featured: false,
              },
              {
                name: "Pro",
                price: "$99",
                period: "per month",
                details: ["20 seats", "5,000 deals", "API access", "Custom workflows", "Dedicated support"],
                featured: true,
              },
              {
                name: "Enterprise",
                price: "Custom",
                period: "contact us",
                details: ["Unlimited seats", "Unlimited deals", "Custom integrations", "Dedicated account manager"],
                featured: false,
              },
            ].map((plan, index) => (
              <motion.div
                key={plan.name}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{
                  duration: 0.5,
                  delay: index * 0.1,
                  ease: [0.25, 0.1, 0.25, 1],
                }}
                whileHover={{
                  y: -8,
                  scale: plan.featured ? 1.02 : 1.01,
                  transition: { duration: 0.3 },
                }}
                className={`relative rounded-2xl border ${
                  plan.featured
                    ? "border-[rgba(255,255,255,0.3)] bg-[rgba(255,255,255,0.08)]"
                    : "border-[rgba(255,255,255,0.1)] bg-[rgba(255,255,255,0.05)]"
                } backdrop-blur-sm p-8 transition-all duration-300 hover:bg-[rgba(255,255,255,0.1)]`}
              >
                {plan.featured && (
                  <motion.div
                    animate={{
                      opacity: [0.7, 1, 0.7],
                    }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                    className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#FFFFFF] text-[#000000] px-4 py-1 rounded-full text-xs font-semibold"
                  >
                    Most Popular
                  </motion.div>
                )}
                <div className="mb-6">
                  <div className="text-lg font-semibold mb-2">{plan.name}</div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-bold">{plan.price}</span>
                    {plan.period !== "forever" && (
                      <span className="text-sm text-[rgba(255,255,255,0.6)]">{plan.period}</span>
                    )}
                  </div>
                </div>
                <ul className="space-y-3 mb-6">
                  {plan.details.map((detail, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-[rgba(255,255,255,0.7)]">
                      <span className="text-[#FFFFFF] mt-1">✓</span>
                      <span>{detail}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  href="/dashboard"
                  className={`block w-full text-center rounded-lg py-3 px-4 font-medium transition-all duration-300 ${
                    plan.featured
                      ? "bg-[#FFFFFF] text-[#000000] hover:bg-[rgba(255,255,255,0.9)]"
                      : "bg-[rgba(255,255,255,0.1)] text-[#FFFFFF] hover:bg-[rgba(255,255,255,0.2)]"
                  }`}
                >
                  Get Started
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-12 sm:py-20 md:py-32 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="rounded-3xl border border-[rgba(255,255,255,0.1)] bg-[rgba(255,255,255,0.05)] backdrop-blur-sm p-12 md:p-16"
          >
            <h2 className="text-[clamp(2rem,4vw,3rem)] font-semibold tracking-tight mb-4">
              Ready to transform your sales?
            </h2>
            <p className="text-lg text-[rgba(255,255,255,0.7)] mb-8 max-w-2xl mx-auto">
              View our live dashboard to see real leads, pipeline, and analytics in action. No credit card required.
            </p>
            <Link
              href="/dashboard"
              className="group inline-flex items-center justify-center rounded-full bg-[#FFFFFF] px-8 py-4 text-base font-medium text-[#000000] transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_rgba(255,255,255,0.3)]"
            >
              <span>View Live Dashboard</span>
              <motion.span
                className="ml-2"
                animate={{ x: [0, 4, 0] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              >
                →
              </motion.span>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 sm:py-12 px-4 sm:px-6 lg:px-8 border-t border-[rgba(255,255,255,0.1)]">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4">
            <p className="text-sm text-[rgba(255,255,255,0.6)]">
              © 2025 Enterprise CRM. All rights reserved.
            </p>
            <p className="text-sm text-[#FFFFFF]">
              Made by{" "}
              <a
                href="https://github.com/aymandakir"
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:opacity-70 transition-opacity"
              >
                Ayman
              </a>{" "}
              with <span className="text-red-500">❤️</span>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
