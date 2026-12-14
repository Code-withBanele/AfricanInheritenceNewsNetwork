import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import { usePageTitle } from "@/lib/hooks";

export default function FeedbackPage() {
  const [form, setForm] = useState({ type: "general", message: "", email: "", website: "" });
  const [status, setStatus] = useState<"editing" | "sending" | "sent">("editing");
  const [error, setError] = useState("");
  usePageTitle("Feedback");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    setError("");
    try {
      await api.send("/feedback", form);
      setStatus("sent");
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Your message was not sent. Please try again.");
      setStatus("editing");
    }
  }

  if (status === "sent") {
    return (
      <div className="bg-paper">
        <div className="page-container pt-8 md:pt-12 pb-20">
          <div className="max-w-lg">
            <p className="text-accent text-xs font-semibold mb-4 font-sans">Thank you</p>
            <h1
              className="font-serif text-4xl md:text-5xl leading-tight mb-5"
             
            >
              We've received your feedback.
            </h1>
            <p className="text-muted text-base leading-relaxed font-sans">
              If you provided an email address and your message requires a response, we will be in touch.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-paper">
      <div className="page-container pt-8 md:pt-12 pb-20">
        <div className="max-w-lg">
          <p className="text-accent text-xs font-semibold mb-4 font-sans">Feedback</p>
          <h1
            className="font-serif text-4xl md:text-5xl leading-tight mb-4"
           
          >
            Share your thoughts.
          </h1>
          <p className="text-muted text-base leading-relaxed mb-12 font-sans">
            Your feedback helps us serve our readers better.
          </p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-7">
            {/* Type */}
            <div>
              <p id="feedback-type" className="text-xs font-semibold text-muted block mb-3 font-sans">Type</p>
              <div role="group" aria-labelledby="feedback-type" className="flex flex-wrap gap-3">
                {["general", "editorial", "correction", "suggestion"].map((type) => (
                  <button
                    key={type}
                    type="button"
                    aria-pressed={form.type === type}
                    onClick={() => setForm({ ...form, type })}
                    className={`text-xs px-4 py-2 border transition-all duration-200 font-sans capitalize ${
                      form.type === type
                        ? "border-accent bg-accent text-on-inverse"
                        : "border-line text-muted hover:border-accent hover:text-accent"
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            {/* Message */}
            <div>
              <label htmlFor="message" className="text-xs font-semibold text-muted block mb-3 font-sans">
                Message <span className="text-accent">*</span>
              </label>
              <textarea
                id="message"
                required
                rows={6}
                maxLength={5000}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="w-full border border-line bg-transparent text-ink text-base p-4 outline-none focus:border-accent transition-colors duration-200 resize-none font-sans"
                placeholder="Your message…"
              />
            </div>

            {/* Email */}
            <div>
              <label htmlFor="email" className="text-xs font-semibold text-muted block mb-3 font-sans">
                Email <span className="text-faint normal-case tracking-normal text-xs">(optional — only if you want a response)</span>
              </label>
              <input
                id="email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full border border-line bg-transparent text-ink text-base px-4 py-3 outline-none focus:border-accent transition-colors duration-200 font-sans"
                placeholder="your@email.com"
              />
            </div>

            {/* Hidden from people. Only bots fill this in. */}
            <div hidden>
              <label htmlFor="website">Website</label>
              <input
                id="website"
                tabIndex={-1}
                autoComplete="off"
                value={form.website}
                onChange={(e) => setForm({ ...form, website: e.target.value })}
              />
            </div>

            {error && <p role="alert" className="border-l-2 border-accent pl-4 text-sm text-ink font-sans">{error}</p>}

            <button
              type="submit"
              disabled={status === "sending"}
              className="self-start disabled:opacity-60 bg-inverse text-on-inverse text-sm px-8 py-4 hover:bg-accent transition-colors duration-200 font-sans"
            >
              {status === "sending" ? "Sending…" : "Send Feedback"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
