"use client";

import React from "react";
import MobileNavMenu from "@/components/MobileNavMenu";
import Footer from "@/components/Footer";
import { ChevronDown } from "lucide-react";

const FAQ: React.FC = () => {
  const faqData = [
    {
      question: "What is The Halftimer?",
      answer: "The Halftimer is a real-time sports utility that tracks halftime durations across major leagues like the NFL, NBA, and college basketball. It helps viewers know exactly when games will resume so they don’t miss live action."
    },
    {
      question: "How does The Halftimer work?",
      answer: "The Halftimer uses official game timing structures and live game context to track halftime in real time. Users can quickly check how much time remains before play resumes."
    },
    {
      question: "Which sports and leagues are supported?",
      answer: "The Halftimer currently supports: NFL, NBA, and College basketball (including March Madness). Additional leagues and sports may be added over time."
    },
    {
      question: "Why should I use The Halftimer?",
      answer: (
        <div className="space-y-2">
          <p>Halftime lengths vary by sport and situation. The Halftimer helps you:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Avoid missing the start of the second half</li>
            <li>Track multiple games more efficiently</li>
            <li>Step away during breaks with confidence</li>
            <li>Stay on top of live sports without constant checking</li>
          </ul>
        </div>
      )
    },
    {
      question: "Is The Halftimer free to use?",
      answer: "Yes. The Halftimer is completely free to use."
    },
    {
      question: "Do I need to create an account?",
      answer: "No account is required. The tool is instantly accessible to all users."
    },
    {
      question: "How accurate is the halftime timer?",
      answer: "The Halftimer is designed to be as accurate as possible based on standard halftime durations and live conditions."
    },
    {
      question: "Who gets the ball at halftime tonight?",
      answer: (
        <div className="space-y-2">
          <p>It depends on how the game started.</p>
          <p><strong>NFL:</strong> The team that did not receive the opening kickoff gets the ball to start the second half. If the coin toss winner deferred, that team receives the second-half kickoff. The Halftimer live updates which team gets the ball- so check the home page during gametime.</p>
          <p><strong>NBA:</strong> The team that did not get first possession off the opening tip gets the ball to start the third quarter.</p>
          <p>Check The Halftimer to see when the second half is about to start.</p>
        </div>
      )
    },
    {
      question: "Can I use The Halftimer on mobile?",
      answer: "Yes. The Halftimer is optimized for both desktop and mobile devices, so you can check halftime from anywhere."
    },
    {
      question: "Does The Halftimer stream games?",
      answer: "No. The Halftimer does not stream or host any live sports content. It is a timing and tracking tool only."
    },
    {
      question: "How is this different from checking the score app?",
      answer: "Score apps show game status, but they don’t clearly track halftime duration or tell you exactly when to return. The Halftimer is specifically designed to solve that gap."
    },
    {
      question: "Who is The Halftimer for?",
      answer: (
        <div className="space-y-2">
          <p>The Halftimer is built for:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Sports fans watching live games</li>
            <li>Viewers following multiple games at once</li>
            <li>People who don’t want to miss key moments after halftime</li>
          </ul>
        </div>
      )
    },
    {
      question: "How can I contact you?",
      answer: "You can reach out through the Contact page for any questions, feedback, or issues."
    },
    {
      question: "Will more features be added?",
      answer: "Yes. The Halftimer is actively being improved with new features, expanded league coverage, and enhanced accuracy."
    }
  ];

  return (
    <div className="min-h-screen flex flex-col items-center bg-gray-50 p-4 pt-20 text-gray-800 relative">
      <MobileNavMenu />
      <div className="max-w-3xl w-full mx-auto bg-white p-8 rounded-lg shadow-lg">
        <div className="flex items-center justify-center gap-4 mb-8">
          <h1 className="text-4xl font-extrabold text-gray-900 text-center">FAQ</h1>
        </div>

        <div className="w-full space-y-2">
          {faqData.map((item) => (
            <details key={item.question} name="halftimer-faq" className="group border rounded-lg px-4 bg-gray-50/50">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-md py-4 text-left font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 [&::-webkit-details-marker]:hidden">
                {item.question}
                <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 transition-transform duration-200 group-open:rotate-180" />
              </summary>
              <div className="text-sm text-gray-600 leading-relaxed pb-4">
                {item.answer}
              </div>
            </details>
          ))}
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default FAQ;