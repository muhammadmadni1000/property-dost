import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AdminPropertyFormPage } from '../pages/admin/AdminPropertyFormPage';
import { PropertyDetailsPage } from '../pages/PropertyDetailsPage';
import { PropertyCard } from '../components/property/PropertyCard';
import * as propertyService from '../services/propertyService';
import type { Property } from '../types/database';
import {
  extractCoordsFromGoogleMapsUrl,
  getGoogleMapsEmbedUrl,
  getGoogleMapsExternalUrl,
  getPropertyDisplayAddress,
  isValidCoordinates,
} from '../utils/location';

describe('Location Utilities', () => {
  it('validates coordinate ranges accurately', () => {
    expect(isValidCoordinates(32.9331, 73.7264)).toBe(true);
    expect(isValidCoordinates(-90, 180)).toBe(true);
    expect(isValidCoordinates(91, 73.7264)).toBe(false);
    expect(isValidCoordinates(32.9331, -181)).toBe(false);
    expect(isValidCoordinates(null, 73.7264)).toBe(false);
  });

  it('extracts coordinates from Google Maps URLs', () => {
    expect(
      extractCoordsFromGoogleMapsUrl(
        'https://www.google.com/maps/place/Citi+Housing+Jhelum/@32.9612,73.7115,15z'
      )
    ).toEqual({ latitude: 32.9612, longitude: 73.7115 });

    expect(
      extractCoordsFromGoogleMapsUrl('https://maps.google.com/?q=32.9331,73.7264')
    ).toEqual({ latitude: 32.9331, longitude: 73.7264 });

    expect(
      extractCoordsFromGoogleMapsUrl('https://maps.app.goo.gl/abcd1234')
    ).toBeNull();
  });

  it('generates safe embed URLs and avoids broken iframes for short/empty links', () => {
    expect(
      getGoogleMapsEmbedUrl({
        latitude: 32.9331,
        longitude: 73.7264,
        google_maps_url: null,
      })
    ).toBe('https://www.google.com/maps?q=32.9331,73.7264&z=15&output=embed');

    expect(
      getGoogleMapsEmbedUrl({
        latitude: null,
        longitude: null,
        google_maps_url: 'https://www.google.com/maps/embed?pb=!1m18!1m12',
      })
    ).toBe('https://www.google.com/maps/embed?pb=!1m18!1m12');

    expect(
      getGoogleMapsEmbedUrl({
        latitude: null,
        longitude: null,
        google_maps_url: 'https://maps.app.goo.gl/shortlink',
      })
    ).toBeNull();

    expect(
      getGoogleMapsEmbedUrl({
        latitude: null,
        longitude: null,
        google_maps_url: null,
      })
    ).toBeNull();
  });

  it('builds external Google Maps URLs and display addresses with fallback', () => {
    expect(
      getGoogleMapsExternalUrl({
        google_maps_url: 'https://maps.app.goo.gl/shortlink',
        latitude: 32.9331,
        longitude: 73.7264,
      })
    ).toBe('https://maps.app.goo.gl/shortlink');

    expect(
      getGoogleMapsExternalUrl({
        google_maps_url: null,
        latitude: 32.9331,
        longitude: 73.7264,
      })
    ).toBe('https://www.google.com/maps?q=32.9331,73.7264');

    expect(
      getGoogleMapsExternalUrl({
        google_maps_url: null,
        latitude: null,
        longitude: null,
      })
    ).toBeNull();

    expect(
      getPropertyDisplayAddress({
        address: 'House 14, Street 3, Block B, Citi Housing, Jhelum',
        location: 'Block B, Citi Housing',
        city: 'Jhelum',
      })
    ).toBe('House 14, Street 3, Block B, Citi Housing, Jhelum');

    expect(
      getPropertyDisplayAddress({
        address: null,
        location: 'Block B, Citi Housing',
        city: 'Jhelum',
      })
    ).toBe('Block B, Citi Housing, Jhelum, Punjab');
  });
});

describe('Property Location Feature - Admin Form, Details Page, and Cards', () => {
  const sampleId = crypto.randomUUID();

  const baseProperty: Property = {
    id: sampleId,
    title: '5 Marla Modern Luxury House',
    property_type: 'House',
    purpose: 'For Sale',
    location: 'Block B, Citi Housing',
    city: 'Jhelum',
    address: 'House 14, Street 3, Block B, Citi Housing Scheme, Jhelum, Punjab',
    google_maps_url: 'https://www.google.com/maps/@32.9612,73.7115,15z',
    latitude: 32.9612,
    longitude: 73.7115,
    area: 5,
    area_unit: 'Marla',
    price: 13500000,
    bedrooms: 3,
    bathrooms: 3,
    description: 'Modern 5 Marla double storey house.',
    features: ['Double Storey', 'Car Porch'],
    image_url: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c',
    images: ['https://images.unsplash.com/photo-1600585154340-be6161a56a0c'],
    status: 'Available',
    dealer_name: 'Malik Tariq Mehmood',
    dealer_phone: '+92 300 5412890',
    dealer_whatsapp: '+923005412890',
  };

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('allows adding a property with full location details and auto-extracts coordinates from Google Maps URL', async () => {
    const createSpy = vi
      .spyOn(propertyService, 'createProperty')
      .mockResolvedValue(baseProperty);

    render(
      <MemoryRouter initialEntries={['/admin/properties/new']}>
        <Routes>
          <Route path="/admin/properties/new" element={<AdminPropertyFormPage />} />
          <Route path="/admin/properties" element={<div>Properties List</div>} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByPlaceholderText(/5 Marla Modern House/i), {
      target: { value: '5 Marla Modern Luxury House' },
    });
    fireEvent.change(screen.getByLabelText(/Location \/ Area Name/i), {
      target: { value: 'Block B, Citi Housing' },
    });
    fireEvent.change(screen.getByLabelText(/Complete Address/i), {
      target: { value: 'House 14, Street 3, Block B, Citi Housing Scheme, Jhelum' },
    });
    fireEvent.change(screen.getByLabelText(/Google Maps URL/i), {
      target: { value: 'https://www.google.com/maps/@32.9612,73.7115,15z' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Write comprehensive property details/i), {
      target: { value: 'Spacious family home' },
    });

    // Coordinates should have been auto-extracted from the Google Maps URL
    expect((screen.getByLabelText(/Latitude/i) as HTMLInputElement).value).toBe('32.9612');
    expect((screen.getByLabelText(/Longitude/i) as HTMLInputElement).value).toBe('73.7115');

    fireEvent.click(screen.getByRole('button', { name: /Create Property/i }));

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledTimes(1);
    });

    expect(createSpy.mock.calls[0][0]).toMatchObject({
      location: 'Block B, Citi Housing',
      city: 'Jhelum',
      address: 'House 14, Street 3, Block B, Citi Housing Scheme, Jhelum',
      google_maps_url: 'https://www.google.com/maps/@32.9612,73.7115,15z',
      latitude: 32.9612,
      longitude: 73.7115,
    });
  });

  it('keeps new location fields optional when adding a property without map data', async () => {
    const minimalProperty: Property = {
      ...baseProperty,
      address: null,
      google_maps_url: null,
      latitude: null,
      longitude: null,
    };
    const createSpy = vi
      .spyOn(propertyService, 'createProperty')
      .mockResolvedValue(minimalProperty);

    render(
      <MemoryRouter initialEntries={['/admin/properties/new']}>
        <Routes>
          <Route path="/admin/properties/new" element={<AdminPropertyFormPage />} />
          <Route path="/admin/properties" element={<div>Properties List</div>} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByPlaceholderText(/5 Marla Modern House/i), {
      target: { value: '10 Marla Plot' },
    });
    fireEvent.change(screen.getByLabelText(/Location \/ Area Name/i), {
      target: { value: 'Jhelum Cantt' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Write comprehensive property details/i), {
      target: { value: 'Corner residential plot' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Create Property/i }));

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledTimes(1);
    });

    expect(createSpy.mock.calls[0][0]).toMatchObject({
      location: 'Jhelum Cantt',
      address: null,
      google_maps_url: null,
      latitude: null,
      longitude: null,
    });
  });

  it('loads and updates location details when editing an existing property', async () => {
    const existingWithoutLocation: Property = {
      ...baseProperty,
      address: null,
      google_maps_url: null,
      latitude: null,
      longitude: null,
    };

    vi.spyOn(propertyService, 'getPropertyById').mockResolvedValue(existingWithoutLocation);
    const updateSpy = vi
      .spyOn(propertyService, 'updateProperty')
      .mockResolvedValue(baseProperty);

    render(
      <MemoryRouter initialEntries={[`/admin/properties/${sampleId}/edit`]}>
        <Routes>
          <Route path="/admin/properties/:id/edit" element={<AdminPropertyFormPage />} />
          <Route path="/admin/properties" element={<div>Properties List</div>} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByDisplayValue('5 Marla Modern Luxury House')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Complete Address/i), {
      target: { value: 'Plot 8, Street 2, Civil Lines, Jhelum' },
    });
    fireEvent.change(screen.getByLabelText(/Latitude/i), {
      target: { value: '32.9405' },
    });
    fireEvent.change(screen.getByLabelText(/Longitude/i), {
      target: { value: '73.7276' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Save Changes/i }));

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(
        sampleId,
        expect.objectContaining({
          address: 'Plot 8, Street 2, Civil Lines, Jhelum',
          google_maps_url: null,
          latitude: 32.9405,
          longitude: 73.7276,
        })
      );
    });
  });

  it('displays Property Location section, complete address, embedded map, and Open in Google Maps button when map data exists', async () => {
    vi.spyOn(propertyService, 'getPropertyById').mockResolvedValue(baseProperty);

    render(
      <MemoryRouter initialEntries={[`/properties/${sampleId}`]}>
        <Routes>
          <Route path="/properties/:id" element={<PropertyDetailsPage />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Property Location/i })).toBeInTheDocument();
    });

    expect(
      screen.getAllByText('House 14, Street 3, Block B, Citi Housing Scheme, Jhelum, Punjab').length
    ).toBeGreaterThanOrEqual(1);

    const openBtn = screen.getByRole('link', { name: /Open in Google Maps/i });
    expect(openBtn).toHaveAttribute('href', baseProperty.google_maps_url);
    expect(openBtn).toHaveAttribute('target', '_blank');

    const mapFrame = screen.getByTitle(`Map for ${baseProperty.title}`);
    expect(mapFrame).toHaveAttribute(
      'src',
      'https://www.google.com/maps?q=32.9612,73.7115&z=15&output=embed'
    );
  });

  it('displays available address without rendering a broken map when no map link or coordinates exist', async () => {
    const addressOnlyProperty: Property = {
      ...baseProperty,
      address: 'Street 9, Civil Lines, Near DC Office, Jhelum',
      google_maps_url: null,
      latitude: null,
      longitude: null,
    };

    vi.spyOn(propertyService, 'getPropertyById').mockResolvedValue(addressOnlyProperty);

    render(
      <MemoryRouter initialEntries={[`/properties/${sampleId}`]}>
        <Routes>
          <Route path="/properties/:id" element={<PropertyDetailsPage />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Property Location/i })).toBeInTheDocument();
    });

    expect(
      screen.getAllByText('Street 9, Civil Lines, Near DC Office, Jhelum').length
    ).toBeGreaterThanOrEqual(1);

    expect(screen.queryByTitle(`Map for ${addressOnlyProperty.title}`)).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Open in Google Maps/i })).not.toBeInTheDocument();
  });

  it('continues showing short location/area name on PropertyCard rather than full address', () => {
    render(
      <MemoryRouter>
        <PropertyCard property={baseProperty} />
      </MemoryRouter>
    );

    expect(screen.getByText('Block B, Citi Housing, Jhelum')).toBeInTheDocument();
    expect(
      screen.queryByText('House 14, Street 3, Block B, Citi Housing Scheme, Jhelum, Punjab')
    ).not.toBeInTheDocument();
  });
});
