"use client";

import { useParams } from "next/navigation";

export default function ContactPage() {
  const { locale } = useParams<{ locale: string }>();
  const isAr = locale === "ar";

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">
        {isAr ? "اتصل بنا" : "Contact Us"}
      </h1>
      <p className="mt-2 text-zinc-500 dark:text-zinc-400">
        {isAr ? "نحب أن نسمع منك. أرسل لنا رسالة وسنرد في أقرب وقت." : "We'd love to hear from you. Send us a message and we'll respond as soon as possible."}
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              {isAr ? "الاسم" : "Name"}
            </label>
            <input type="text" className="mt-1 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-4 py-2.5 text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100" />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              {isAr ? "البريد الإلكتروني" : "Email"}
            </label>
            <input type="email" className="mt-1 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-4 py-2.5 text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100" />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              {isAr ? "الموضوع" : "Subject"}
            </label>
            <input type="text" className="mt-1 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-4 py-2.5 text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100" />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              {isAr ? "الرسالة" : "Message"}
            </label>
            <textarea rows={5} className="mt-1 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-4 py-2.5 text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100" />
          </div>
          <button type="submit" className="rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
            {isAr ? "إرسال" : "Send Message"}
          </button>
        </form>

        <div className="space-y-6">
          {[
            { icon: "📍", title: isAr ? "العنوان" : "Address", text: isAr ? "عمان، الأردن" : "Amman, Jordan" },
            { icon: "📞", title: isAr ? "الهاتف" : "Phone", text: "+962 6 XXX XXXX" },
            { icon: "📧", title: isAr ? "البريد الإلكتروني" : "Email", text: "support@circuitbay.jo" },
            { icon: "⏰", title: isAr ? "ساعات العمل" : "Working Hours", text: isAr ? "السبت - الخميس: 9 ص - 9 م" : "Sat - Thu: 9AM - 9PM" },
          ].map((info) => (
            <div key={info.title} className="flex gap-3">
              <span className="text-2xl">{info.icon}</span>
              <div>
                <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{info.title}</p>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">{info.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
