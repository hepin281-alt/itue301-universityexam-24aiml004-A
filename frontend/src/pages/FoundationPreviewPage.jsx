import React, { useState } from 'react';
import {
  CalendarCheck2,
  Clock,
  HeartPulse,
  Mail,
  Phone,
  Shield,
  Video,
} from 'lucide-react';
import { Badge, Button, Card, Input, LoadingSpinner } from '../components/ui';

export function FoundationPreviewPage({ sectionTitle = 'MediSlot Design Foundation' }) {
  const [sampleEmail, setSampleEmail] = useState('');
  const [samplePhone, setSamplePhone] = useState('');

  return (
    <>
      <section className="hero-banner" aria-labelledby="hero-heading">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          <Badge variant="blue" icon={<HeartPulse size={14} />}>
            MediSlot Healthcare OS
          </Badge>
          <Badge variant="teal" icon={<Video size={14} />}>
            In-Person &amp; Video Visits
          </Badge>
          <Badge variant="purple" icon={<Shield size={14} />}>
            Zero-Clash Scheduling
          </Badge>
        </div>

        <h1 id="hero-heading">{sectionTitle}</h1>
        <p style={{ color: 'var(--color-text-secondary)', maxWidth: '62ch' }}>
          Apple-inspired minimalist clinic platform built on an 8px spacing grid, Inter
          typography, and accessible healthcare UI primitives.
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginTop: '8px' }}>
          <Button variant="primary" icon={<CalendarCheck2 size={16} />}>
            Primary Action
          </Button>
          <Button variant="secondary" icon={<Clock size={16} />}>
            Secondary Action
          </Button>
          <Button variant="ghost">Ghost Action</Button>
          <Button variant="danger">Cancel Visit</Button>
        </div>
      </section>

      <div className="grid-2">
        <Card
          title="Accessible Form Primitives"
          subtitle="Labeled inputs with icons, hints, and 48px touch targets"
        >
          <form
            onSubmit={(e) => e.preventDefault()}
            style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
          >
            <Input
              label="Patient Email"
              type="email"
              name="previewEmail"
              autoComplete="username"
              spellCheck={false}
              placeholder="aarav@medislot.com"
              value={sampleEmail}
              onChange={(e) => setSampleEmail(e.target.value)}
              icon={<Mail size={18} />}
              hint="Used for appointment confirmations."
              required
            />
            <Input
              label="Mobile Number"
              type="tel"
              name="previewPhone"
              inputMode="numeric"
              placeholder="9876543210"
              value={samplePhone}
              onChange={(e) => setSamplePhone(e.target.value)}
              icon={<Phone size={18} />}
              hint="10-digit clinic contact number."
            />
            <div>
              <Button type="submit" variant="primary">
                Preview Submit
              </Button>
            </div>
          </form>
        </Card>

        <Card
          title="Status Badges & Feedback"
          subtitle="Semantic appointment pills and non-blocking loading indicators"
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              <Badge variant="blue">booked</Badge>
              <Badge variant="teal">checked-in</Badge>
              <Badge variant="orange">in-consultation</Badge>
              <Badge variant="green">completed</Badge>
              <Badge variant="grey">cancelled</Badge>
              <Badge variant="purple">VIDEO</Badge>
            </div>

            <div
              style={{
                padding: '16px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--color-bg)',
                border: '1px solid var(--color-border)',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <LoadingSpinner label="Checking clinic slot availability..." />
              <LoadingSpinner size="lg" label="Loading doctor schedule..." />
            </div>
          </div>
        </Card>
      </div>

      <div className="grid-3">
        <Card title="8px Spacing Grid" subtitle="Consistent visual rhythm">
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)' }}>
            All padding, gaps, and layout margins align to multiples of 8px for clean scanability.
          </p>
        </Card>
        <Card title="12–18px Card Radius" subtitle="Soft SaaS geometry">
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)' }}>
            White surfaces over #F8FAFC canvas with crisp borders and subtle depth shadows.
          </p>
        </Card>
        <Card title="Responsive Navigation" subtitle="Desktop, tablet & mobile">
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)' }}>
            Persistent sidebar on desktop, inline header links on tablet, and slide-out drawer on mobile.
          </p>
        </Card>
      </div>
    </>
  );
}

export default FoundationPreviewPage;
