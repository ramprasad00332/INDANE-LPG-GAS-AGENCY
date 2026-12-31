import React, { useState } from 'react';
import { CheckCircle2, Star } from 'lucide-react';
import type { CustomerReviewItem, WebsiteSettings } from '../lib/types.ts';
import { isSafeHttpUrl } from '../lib/media.ts';

interface ReviewsPageProps {
  reviews: CustomerReviewItem[];
  settings: WebsiteSettings;
}

export function ReviewsPage({ reviews, settings }: ReviewsPageProps) {
  const [customerName, setCustomerName] = useState('');
  const [villageName, setVillageName] = useState('');
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerName, villageName, rating, message, photoUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to submit review.');
        return;
      }
      setSuccess(data.message || 'Thank you! Your review has been submitted for approval.');
      setCustomerName('');
      setVillageName('');
      setRating(5);
      setMessage('');
      setPhotoUrl('');
    } catch {
      setError('Connection error while submitting your review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="py-12 sm:py-16 bg-[#F4F6FA]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-sm font-semibold text-[#0026AE] mb-2">Customer Feedback</p>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight text-[#202124] mb-3">
            Our Customers, Our Priority
          </h1>
          <p className="text-base text-[#202124]/75">
            Your convenience and satisfaction matter to us. Only verified, genuine customer reviews
            approved by our agency appear publicly.
          </p>
          {settings.googleBusinessUrl && isSafeHttpUrl(settings.googleBusinessUrl) && (
            <a
              href={settings.googleBusinessUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block mt-3 text-sm font-semibold text-[#0026AE] hover:underline"
            >
              View our Google Business Profile
            </a>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Approved Reviews List */}
          <div className="lg:col-span-7 space-y-4">
            {reviews.length === 0 ? (
              <div className="bg-[#FDFDFD] border border-[#202124]/10 rounded-xl p-10 text-center">
                <Star className="w-8 h-8 text-[#FD5301] mx-auto mb-3" aria-hidden="true" />
                <h2 className="font-display font-bold text-xl text-[#202124] mb-2">
                  No Published Reviews Yet
                </h2>
                <p className="text-sm text-[#202124]/70">
                  Be the first customer in Nala to share feedback about our home delivery service.
                </p>
              </div>
            ) : (
              reviews.map((review) => (
                <div
                  key={review.id}
                  className="bg-[#FDFDFD] border border-[#202124]/10 rounded-xl p-6"
                >
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-0.5" aria-label={`${review.rating} out of 5 stars`}>
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-4 h-4 ${
                            i < review.rating ? 'text-[#FD5301] fill-[#FD5301]' : 'text-[#202124]/20'
                          }`}
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                    <span className="text-xs text-[#202124]/50 tabular-nums">
                      {new Date(review.createdAt).toLocaleDateString('en-IN')}
                    </span>
                  </div>
                  <p className="text-sm text-[#202124]/85 leading-relaxed mb-4">
                    &ldquo;{review.message}&rdquo;
                  </p>
                  {review.photoUrl && isSafeHttpUrl(review.photoUrl) && (
                    <img
                      src={review.photoUrl}
                      alt={`Review photo from ${review.customerName}`}
                      referrerPolicy="no-referrer"
                      className="w-40 h-28 object-cover rounded-lg mb-4"
                    />
                  )}
                  <p className="text-sm font-semibold text-[#202124]">
                    {review.customerName}
                    {review.villageName && (
                      <span className="font-normal text-[#202124]/60"> · {review.villageName}</span>
                    )}
                  </p>
                </div>
              ))
            )}
          </div>

          {/* Submit Review Form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-5 bg-[#FDFDFD] border border-[#202124]/10 rounded-xl p-6 sm:p-8 space-y-4"
          >
            <h2 className="font-display font-bold text-xl text-[#202124]">Write a Review</h2>

            {error && (
              <div className="p-3 rounded-lg bg-[#FFF4EE] border border-[#FD5301]/30 text-sm text-[#9A2E00]">
                {error}
              </div>
            )}
            {success && (
              <div className="p-3 rounded-lg bg-[#EEF2FF] border border-[#0026AE]/25 text-sm text-[#0026AE] flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{success}</span>
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold text-[#202124] mb-1.5" htmlFor="rev-name">
                Your Name *
              </label>
              <input
                id="rev-name"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#202124]/20 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0026AE]"
                placeholder="Customer name"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#202124] mb-1.5" htmlFor="rev-village">
                Village / Locality
              </label>
              <input
                id="rev-village"
                value={villageName}
                onChange={(e) => setVillageName(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#202124]/20 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0026AE]"
                placeholder="e.g., Nala, Gopalpur"
              />
            </div>

            <div>
              <span className="block text-sm font-semibold text-[#202124] mb-1.5">Rating *</span>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setRating(value)}
                    className="p-1.5 rounded-lg hover:bg-[#F4F6FA] transition-colors"
                    aria-label={`Rate ${value} star${value > 1 ? 's' : ''}`}
                  >
                    <Star
                      className={`w-6 h-6 ${
                        value <= rating ? 'text-[#FD5301] fill-[#FD5301]' : 'text-[#202124]/25'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#202124] mb-1.5" htmlFor="rev-msg">
                Your Review *
              </label>
              <textarea
                id="rev-msg"
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#202124]/20 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0026AE]"
                placeholder="Share your experience with our agency..."
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#202124] mb-1.5" htmlFor="rev-photo">
                Optional Photo URL
              </label>
              <input
                id="rev-photo"
                type="url"
                value={photoUrl}
                onChange={(e) => setPhotoUrl(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#202124]/20 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0026AE]"
                placeholder="https://..."
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 bg-[#FD5301] hover:bg-[#E04800] disabled:bg-[#202124]/25 text-white text-sm font-bold rounded-lg transition-colors"
            >
              {submitting ? 'Submitting...' : 'Submit Review'}
            </button>
            <p className="text-xs text-[#202124]/55">
              Reviews are checked by our team before being displayed publicly.
            </p>
          </form>
        </div>
      </div>
    </section>
  );
}
