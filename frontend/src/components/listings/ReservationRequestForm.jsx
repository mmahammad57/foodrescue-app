import { useState } from 'react';
import { Link } from 'react-router-dom';
import { createTransaction } from '../../api/transactions';
import { useUser } from '../../hooks/useUser';
import { formatPickupWindow, formatPrice } from '../../utils/formatters';
import './ReservationRequestForm.css';

function validateQuantity(rawValue, maxAvailable) {
  const trimmed = String(rawValue).trim();
  if (!trimmed) {
    return 'Please enter the number of packages you want to reserve.';
  }
  if (!/^\d+$/.test(trimmed)) {
    return 'Quantity must be a whole number (no decimals or negative values).';
  }
  const qty = Number(trimmed);
  if (qty < 1) {
    return 'Quantity must be at least 1 package.';
  }
  if (qty > maxAvailable) {
    return `Only ${maxAvailable} ${maxAvailable === 1 ? 'package is' : 'packages are'} currently available.`;
  }
  return '';
}

export function ReservationRequestForm({
  listing,
  pickupWindow,
  initialQuantity = 1,
  onReservationCreated,
}) {
  const { currentUser, isBusiness, isCustomer } = useUser();

  const availableQuantity =
    pickupWindow?.availableQuantity ?? listing.availableQuantity ?? 0;
  const isExpired = Boolean(listing.expired || pickupWindow?.expired);
  const originalPrice = listing.attributes?.originalPrice ?? listing.price;

  // Determine a safe default quantity (supports pre-fill from Waitlist "Claim Now")
  const defaultQty =
    Number.isInteger(initialQuantity) && initialQuantity >= 1
      ? Math.min(initialQuantity, Math.max(1, availableQuantity))
      : 1;

  const [quantityInput, setQuantityInput] = useState(String(defaultQty));
  const [pickupNote, setPickupNote] = useState('');
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [createdTransaction, setCreatedTransaction] = useState(null);

  // Check batch availability and account role eligibility first
  let blockedReason = null;
  if (listing.status === 'archived') {
    blockedReason = {
      tone: 'neutral',
      title: 'Batch archived',
      message: 'This surplus food batch has been archived and is no longer open for reservations.',
    };
  } else if (listing.status === 'inactive') {
    blockedReason = {
      tone: 'neutral',
      title: 'Batch currently inactive',
      message: 'This surplus food batch is paused by the business right now.',
    };
  } else if (!pickupWindow || pickupWindow.status !== 'active') {
    blockedReason = {
      tone: 'neutral',
      title: 'No active pickup window',
      message: 'This batch does not have an active pickup window available for reservation.',
    };
  } else if (isExpired) {
    blockedReason = {
      tone: 'danger',
      title: 'Pickup window expired',
      message: 'The pickup window for this surplus batch has already ended, so reservations are closed.',
    };
  } else if (availableQuantity <= 0) {
    blockedReason = {
      tone: 'danger',
      title: 'Sold out',
      message: 'All packages in this surplus batch have been reserved.',
    };
  } else if (!currentUser) {
    blockedReason = {
      tone: 'info',
      title: 'Select a customer account',
      message: 'Choose a customer account in the top navigation bar to reserve packages.',
    };
  } else if (isBusiness || currentUser.id === listing.providerId || !isCustomer) {
    blockedReason = {
      tone: 'warning',
      title: 'Customer account required',
      message:
        currentUser.id === listing.providerId
          ? 'You cannot reserve your own business batch. Switch to a Customer account in the top bar to test reservations.'
          : 'Only Customer accounts can reserve surplus food packages. Switch to a Customer account in the top bar to reserve.',
    };
  }

  if (blockedReason) {
    return (
      <section className="reservation-card card" aria-labelledby="reservation-heading">
        <h2 id="reservation-heading" className="reservation-card__title">
          Reserve Package
        </h2>
        <div
          className={`reservation-banner reservation-banner--${blockedReason.tone}`}
          role="status"
        >
          <p className="reservation-banner__title">{blockedReason.title}</p>
          <p className="reservation-banner__text">{blockedReason.message}</p>
        </div>
      </section>
    );
  }

  const quantityError = validateQuantity(quantityInput, availableQuantity);
  const validQuantity = quantityError ? 0 : Number(quantityInput.trim());

  // Dynamic price & savings calculations (M06.02, FR05, FR06)
  const unitSavings = Math.max(0, originalPrice - listing.price);
  const estimatedTotal = listing.price * validQuantity;
  const potentialSavings = unitSavings * validQuantity;
  const pickupWindowText = formatPickupWindow(pickupWindow.startAt, pickupWindow.endAt);

  async function handleSubmit(event) {
    event.preventDefault();
    setTouched(true);
    setSubmitError('');

    const validationMessage = validateQuantity(quantityInput, availableQuantity);
    if (validationMessage || submitting) {
      return;
    }

    setSubmitting(true);

    try {
      const trimmedNote = pickupNote.trim();
      const payload = {
        listingId: listing.id,
        availabilityId: pickupWindow.id,
        quantity: Number(quantityInput.trim()),
        requestDetails: trimmedNote ? { pickupNote: trimmedNote } : {},
        consumerNote: trimmedNote || null,
      };

      const transaction = await createTransaction(payload);
      setCreatedTransaction(transaction);
      setPickupNote('');
      setQuantityInput('1');
      setTouched(false);

      if (typeof onReservationCreated === 'function') {
        onReservationCreated(transaction);
      }
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Could not submit your reservation request. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="reservation-card card" aria-labelledby="reservation-heading">
      <div className="reservation-card__header">
        <h2 id="reservation-heading" className="reservation-card__title">
          Reserve Package
        </h2>
        <span className="reservation-card__stock-pill">
          {availableQuantity} {availableQuantity === 1 ? 'package' : 'packages'} available
        </span>
      </div>

      {/* Confirmation banner after successful submission (M06.05) */}
      {createdTransaction && (
        <div className="reservation-banner reservation-banner--success" role="status">
          <p className="reservation-banner__title">Reservation request submitted!</p>
          <p className="reservation-banner__text">
            Request <strong>{createdTransaction.id}</strong> is now{' '}
            <strong>{createdTransaction.status}</strong> for{' '}
            <strong>
              {createdTransaction.quantity}{' '}
              {createdTransaction.quantity === 1 ? 'package' : 'packages'}
            </strong>{' '}
            at a locked total of <strong>{formatPrice(createdTransaction.totalPrice)}</strong>
            {createdTransaction.savings > 0 && (
              <> (saving {formatPrice(createdTransaction.savings)})</>
            )}
            .
          </p>
          <div className="reservation-banner__actions">
            <Link
              to={`/transactions/${createdTransaction.id}`}
              className="btn btn--primary reservation-banner__link"
            >
              View Reservation →
            </Link>
          </div>
        </div>
      )}

      {submitError && (
        <div className="reservation-banner reservation-banner--danger" role="alert">
          <p className="reservation-banner__title">Reservation could not be created</p>
          <p className="reservation-banner__text">{submitError}</p>
        </div>
      )}

      <form className="reservation-form" onSubmit={handleSubmit} noValidate>
        <div className="reservation-form__field">
          <label htmlFor="reserve-quantity" className="reservation-form__label">
            Number of packages (1 – {availableQuantity})
          </label>
          <input
            id="reserve-quantity"
            type="number"
            min={1}
            max={availableQuantity}
            step={1}
            inputMode="numeric"
            className={`reservation-form__input${
              touched && quantityError ? ' reservation-form__input--error' : ''
            }`}
            value={quantityInput}
            onChange={(e) => {
              setQuantityInput(e.target.value);
              setTouched(true);
              if (submitError) setSubmitError('');
            }}
            onBlur={() => setTouched(true)}
            aria-invalid={Boolean(touched && quantityError)}
            aria-describedby={touched && quantityError ? 'reserve-quantity-error' : undefined}
            disabled={submitting}
          />
          {touched && quantityError && (
            <p id="reserve-quantity-error" className="reservation-form__error" role="alert">
              {quantityError}
            </p>
          )}
        </div>

        <div className="reservation-form__field">
          <label htmlFor="reserve-note" className="reservation-form__label">
            Pickup note <span className="reservation-form__optional">(optional)</span>
          </label>
          <textarea
            id="reserve-note"
            rows={2}
            maxLength={300}
            className="reservation-form__textarea"
            placeholder="e.g., I will arrive around 16:30 and bring my own bag."
            value={pickupNote}
            onChange={(e) => setPickupNote(e.target.value)}
            disabled={submitting}
          />
        </div>

        {/* Pre-submit reservation & pricing summary (M06.02, M06.03) */}
        <div className="reservation-summary" aria-label="Reservation summary">
          <h3 className="reservation-summary__heading">Reservation Summary</h3>
          <dl className="reservation-summary__list">
            <div className="reservation-summary__row">
              <dt>Batch</dt>
              <dd>{listing.title}</dd>
            </div>
            <div className="reservation-summary__row">
              <dt>Pickup window</dt>
              <dd>{pickupWindowText}</dd>
            </div>
            <div className="reservation-summary__row">
              <dt>Selected quantity</dt>
              <dd>
                {validQuantity > 0
                  ? `${validQuantity} ${validQuantity === 1 ? 'package' : 'packages'}`
                  : '—'}
              </dd>
            </div>
            <div className="reservation-summary__row">
              <dt>Unit price</dt>
              <dd>{formatPrice(listing.price)}</dd>
            </div>
            <div className="reservation-summary__row reservation-summary__row--total">
              <dt>Estimated total</dt>
              <dd>{validQuantity > 0 ? formatPrice(estimatedTotal) : '—'}</dd>
            </div>
            <div className="reservation-summary__row reservation-summary__row--savings">
              <dt>Potential savings</dt>
              <dd>{validQuantity > 0 ? formatPrice(potentialSavings) : '—'}</dd>
            </div>
          </dl>
        </div>

        <button
          type="submit"
          className="btn btn--primary reservation-form__submit"
          disabled={submitting || Boolean(quantityError)}
        >
          {submitting ? 'Submitting...' : 'Reserve Package'}
        </button>
      </form>
    </section>
  );
}

export default ReservationRequestForm;
