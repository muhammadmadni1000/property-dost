import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { Navbar } from '../components/layout/Navbar';
import { Footer } from '../components/layout/Footer';
import { ContactPage } from '../pages/ContactPage';
import { PropertyCard } from '../components/property/PropertyCard';
import { PropertyDetailsPage } from '../pages/PropertyDetailsPage';
import * as propertyService from '../services/propertyService';
import type { Property } from '../types/database';
import {
  getWhatsAppUrl,
  OFFICIAL_WHATSAPP_DISPLAY,
  OFFICIAL_WHATSAPP_NUMBER,
  OFFICIAL_WHATSAPP_URL,
} from '../utils/formatters';

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: null,
    session: null,
    loading: false,
    login: vi.fn(),
    logout: vi.fn(),
  }),
}));

vi.mock('../components/common/ConnectionStatusBadge', () => ({
  ConnectionStatusBadge: () => <span data-testid="connection-badge">Connected</span>,
}));

describe('WhatsApp Contact Configuration (+92 335 9509610)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('uses 923359509610 as the official WhatsApp destination', () => {
    expect(OFFICIAL_WHATSAPP_NUMBER).toBe('923359509610');
    expect(OFFICIAL_WHATSAPP_DISPLAY).toBe('+92 335 9509610');
    expect(OFFICIAL_WHATSAPP_URL).toBe('https://wa.me/923359509610');
    expect(getWhatsAppUrl()).toBe('https://wa.me/923359509610');
  });

  it('displays clickable WhatsApp: +92 335 9509610 with icon in the top contact bar', () => {
    render(
      <MemoryRouter>
        <Navbar />
      </MemoryRouter>
    );

    const whatsappLink = screen.getByRole('link', {
      name: /Chat on WhatsApp at \+92 335 9509610/i,
    });
    expect(whatsappLink).toHaveTextContent('WhatsApp: +92 335 9509610');
    expect(whatsappLink).toHaveAttribute('href', 'https://wa.me/923359509610');
    expect(whatsappLink).toHaveAttribute('target', '_blank');
    expect(whatsappLink.querySelector('svg')).not.toBeNull();
    expect(screen.queryByText(/\+92 300 1234567/)).not.toBeInTheDocument();
  });

  it('updates Footer contact number and WhatsApp CTA to https://wa.me/923359509610', () => {
    render(
      <MemoryRouter>
        <Footer />
      </MemoryRouter>
    );

    const contactLink = screen.getByRole('link', {
      name: /WhatsApp: \+92 335 9509610/i,
    });
    expect(contactLink).toHaveAttribute('href', 'https://wa.me/923359509610');
    expect(contactLink).toHaveAttribute('target', '_blank');
    expect(contactLink.querySelector('svg')).not.toBeNull();

    const chatBtn = screen.getByRole('link', { name: /Chat on WhatsApp/i });
    expect(chatBtn.getAttribute('href')).toMatch(/^https:\/\/wa\.me\/923359509610/);
    expect(screen.queryByText(/\+92 300 1234567/)).not.toBeInTheDocument();
  });

  it('makes ContactPage helpline clickable and opens WhatsApp directly', () => {
    render(
      <MemoryRouter>
        <ContactPage />
      </MemoryRouter>
    );

    const helplineLink = screen.getByRole('link', {
      name: /Official WhatsApp Helpline.*\+92 335 9509610/i,
    });
    expect(helplineLink).toHaveAttribute('href', 'https://wa.me/923359509610');
    expect(helplineLink).toHaveAttribute('target', '_blank');
    expect(helplineLink.querySelector('svg')).not.toBeNull();

    const deskBtn = screen.getByRole('link', { name: /Instant WhatsApp Desk/i });
    expect(deskBtn.getAttribute('href')).toMatch(/^https:\/\/wa\.me\/923359509610/);
    expect(screen.queryByText(/\+92 300 1234567/)).not.toBeInTheDocument();
  });

  it('uses 923359509610 as fallback on PropertyCard and PropertyDetailsPage', async () => {
    const propId = crypto.randomUUID();
    const propertyWithoutDealerPhone: Property = {
      id: propId,
      title: '5 Marla House',
      property_type: 'House',
      purpose: 'For Sale',
      location: 'Citi Housing',
      city: 'Jhelum',
      area: 5,
      area_unit: 'Marla',
      price: 13500000,
      bedrooms: 3,
      bathrooms: 3,
      description: 'Modern house.',
      features: ['Car Porch'],
      image_url: 'https://example.com/house.jpg',
      images: ['https://example.com/house.jpg'],
      status: 'Available',
    };

    render(
      <MemoryRouter>
        <PropertyCard property={propertyWithoutDealerPhone} />
      </MemoryRouter>
    );

    const cardWhatsapp = screen.getByRole('link', { name: /WhatsApp dealer/i });
    expect(cardWhatsapp.getAttribute('href')).toMatch(/^https:\/\/wa\.me\/923359509610/);

    vi.spyOn(propertyService, 'getPropertyById').mockResolvedValue(propertyWithoutDealerPhone);

    render(
      <MemoryRouter initialEntries={[`/properties/${propId}`]}>
        <Routes>
          <Route path="/properties/:id" element={<PropertyDetailsPage />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('+92 335 9509610')).toBeInTheDocument();
    });

    const dealerPhoneLink = screen.getByRole('link', { name: /\+92 335 9509610/i });
    expect(dealerPhoneLink.getAttribute('href')).toMatch(/^https:\/\/wa\.me\/923359509610/);
    expect(screen.queryByText(/\+92 300 1234567/)).not.toBeInTheDocument();
  });
});
