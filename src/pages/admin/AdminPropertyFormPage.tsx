import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  ArrowLeft, 
  Save, 
  Building2, 
  AlertCircle, 
  Loader2,
  Check,
  MapPin,
  ExternalLink
} from 'lucide-react';
import { getPropertyById, createProperty, updateProperty } from '../../services/propertyService';
import type { Property, PropertyType, PropertyPurpose, PropertyStatus } from '../../types/database';
import {
  OFFICIAL_WHATSAPP_DISPLAY,
  OFFICIAL_WHATSAPP_NUMBER,
} from '../../utils/formatters';
import {
  extractCoordsFromGoogleMapsUrl,
  getGoogleMapsEmbedUrl,
  getGoogleMapsExternalUrl,
  isShortGoogleMapsUrl,
  isValidCoordinates,
  isValidHttpUrl,
  parseCoordinate,
} from '../../utils/location';

export const AdminPropertyFormPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditing = Boolean(id);

  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form Fields
  const [title, setTitle] = useState('');
  const [propertyType, setPropertyType] = useState<PropertyType>('House');
  const [purpose, setPurpose] = useState<PropertyPurpose>('For Sale');
  const [location, setLocation] = useState('');
  const [city, setCity] = useState('Jhelum');
  const [address, setAddress] = useState('');
  const [googleMapsUrl, setGoogleMapsUrl] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [area, setArea] = useState<number | ''>(5);
  const [areaUnit, setAreaUnit] = useState('Marla');
  const [price, setPrice] = useState<number | ''>(13500000);
  const [bedrooms, setBedrooms] = useState<number | ''>(3);
  const [bathrooms, setBathrooms] = useState<number | ''>(3);
  const [description, setDescription] = useState('');
  const [featuresInput, setFeaturesInput] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [status, setStatus] = useState<PropertyStatus>('Available');
  const [dealerName, setDealerName] = useState('Malik Tariq Mehmood');
  const [dealerPhone, setDealerPhone] = useState(OFFICIAL_WHATSAPP_DISPLAY);
  const [dealerWhatsapp, setDealerWhatsapp] = useState(`+${OFFICIAL_WHATSAPP_NUMBER}`);

  useEffect(() => {
    if (isEditing && id) {
      const propertyId = id;
      async function loadExisting() {
        try {
          setLoading(true);
          const data = await getPropertyById(propertyId);
          setTitle(data.title);
          setPropertyType(data.property_type);
          setPurpose(data.purpose);
          setLocation(data.location);
          setCity(data.city);
          setAddress(data.address || '');
          setGoogleMapsUrl(data.google_maps_url || '');
          setLatitude(
            data.latitude !== null && data.latitude !== undefined ? String(data.latitude) : ''
          );
          setLongitude(
            data.longitude !== null && data.longitude !== undefined ? String(data.longitude) : ''
          );
          setArea(data.area);
          setAreaUnit(data.area_unit || 'Marla');
          setPrice(data.price);
          setBedrooms(data.bedrooms);
          setBathrooms(data.bathrooms);
          setDescription(data.description);
          setFeaturesInput((data.features || []).join(', '));
          setImageUrl(data.image_url || '');
          setStatus(data.status);
          setDealerName(data.dealer_name || '');
          setDealerPhone(data.dealer_phone || '');
          setDealerWhatsapp(data.dealer_whatsapp || '');
        } catch (err: any) {
          setError(err.message || 'Unable to load property details.');
        } finally {
          setLoading(false);
        }
      }
      loadExisting();
    }
  }, [id, isEditing]);

  const handleGoogleMapsUrlChange = (value: string) => {
    setGoogleMapsUrl(value);
    const extracted = extractCoordsFromGoogleMapsUrl(value);
    if (extracted && !latitude.trim() && !longitude.trim()) {
      setLatitude(String(extracted.latitude));
      setLongitude(String(extracted.longitude));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedMapsUrl = googleMapsUrl.trim();
    if (trimmedMapsUrl && !isValidHttpUrl(trimmedMapsUrl)) {
      setError('Please enter a valid Google Maps URL starting with http:// or https://.');
      return;
    }

    const hasLat = latitude.trim() !== '';
    const hasLng = longitude.trim() !== '';
    if (hasLat !== hasLng) {
      setError('Please provide both Latitude and Longitude, or leave both empty.');
      return;
    }

    const parsedLat = hasLat ? parseCoordinate(latitude) : null;
    const parsedLng = hasLng ? parseCoordinate(longitude) : null;

    if (hasLat && hasLng && !isValidCoordinates(parsedLat, parsedLng)) {
      setError('Coordinates out of range. Latitude must be between -90 and 90, and Longitude between -180 and 180.');
      return;
    }

    setSaving(true);

    try {
      const parsedFeatures = featuresInput
        .split(',')
        .map((f) => f.trim())
        .filter(Boolean);

      const payload = {
        title: title.trim(),
        property_type: propertyType,
        purpose,
        location: location.trim(),
        city: city.trim(),
        address: address.trim() || null,
        google_maps_url: trimmedMapsUrl || null,
        latitude: parsedLat,
        longitude: parsedLng,
        area: Number(area) || 0,
        area_unit: areaUnit.trim(),
        price: Number(price) || 0,
        bedrooms: Number(bedrooms) || 0,
        bathrooms: Number(bathrooms) || 0,
        description: description.trim(),
        features: parsedFeatures,
        image_url: imageUrl.trim() || 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
        images: [imageUrl.trim() || 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80'],
        status,
        dealer_name: dealerName.trim(),
        dealer_phone: dealerPhone.trim(),
        dealer_whatsapp: dealerWhatsapp.trim(),
      };

      if (isEditing && id) {
        await updateProperty(id, payload);
      } else {
        // CRITICAL: ID is generated by Supabase PostgreSQL gen_random_uuid(). We do NOT supply an ID.
        await createProperty(payload);
      }

      navigate('/admin/properties');
    } catch (err: any) {
      setError(err.message || 'Unable to save property to Supabase.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 text-center space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-gold-500 mx-auto" />
        <p className="text-xs font-semibold text-slate-600">Loading property from Supabase...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-6">
      
      {/* Top Breadcrumb */}
      <div>
        <Link
          to="/admin/properties"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-navy-950 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Properties List</span>
        </Link>
      </div>

      <div>
        <h1 className="text-2xl font-black text-navy-950">
          {isEditing ? 'Edit Property Listing' : 'Add New Property Listing'}
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          {isEditing
            ? `Editing property with Supabase ID: ${id}`
            : 'PostgreSQL will automatically generate a legitimate UUID upon creation.'}
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
        
        {/* Title */}
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
            Listing Title <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            required
            placeholder="e.g. 5 Marla Modern House in Citi Housing Jhelum"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full py-2.5 px-3.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-gold-500/20 focus:border-gold-500"
          />
        </div>

        {/* Type & Purpose Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
              Property Type <span className="text-rose-500">*</span>
            </label>
            <select
              value={propertyType}
              onChange={(e) => setPropertyType(e.target.value as PropertyType)}
              className="w-full py-2.5 px-3 text-xs rounded-xl border border-slate-200 bg-slate-50 font-semibold focus:outline-none"
            >
              <option value="House">House</option>
              <option value="Plot">Plot</option>
              <option value="Flat">Flat</option>
              <option value="Shop">Shop</option>
              <option value="Office">Office</option>
              <option value="Agricultural Land">Agricultural Land</option>
              <option value="Commercial Property">Commercial Property</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
              Purpose <span className="text-rose-500">*</span>
            </label>
            <select
              value={purpose}
              onChange={(e) => setPurpose(e.target.value as PropertyPurpose)}
              className="w-full py-2.5 px-3 text-xs rounded-xl border border-slate-200 bg-slate-50 font-semibold focus:outline-none"
            >
              <option value="For Sale">For Sale</option>
              <option value="For Rent">For Rent</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
              Status <span className="text-rose-500">*</span>
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as PropertyStatus)}
              className="w-full py-2.5 px-3 text-xs rounded-xl border border-slate-200 bg-slate-50 font-semibold focus:outline-none"
            >
              <option value="Available">Available</option>
              <option value="Sold">Sold</option>
              <option value="Rented">Rented</option>
            </select>
          </div>
        </div>

        {/* Location Section */}
        <div className="p-5 rounded-2xl bg-slate-50/80 border border-slate-200 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-navy-950 text-gold-400 flex items-center justify-center shrink-0">
                <MapPin className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-navy-950">Location</h2>
                <p className="text-[11px] text-slate-500">
                  Short area name appears on cards; complete address &amp; map fields are optional.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="property-location"
                className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1"
              >
                Location / Area Name <span className="text-rose-500">*</span>
              </label>
              <input
                id="property-location"
                type="text"
                required
                placeholder="e.g. Block B, Citi Housing Scheme"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full py-2.5 px-3.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-gold-500/20 focus:border-gold-500"
              />
            </div>

            <div>
              <label
                htmlFor="property-city"
                className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1"
              >
                City <span className="text-rose-500">*</span>
              </label>
              <input
                id="property-city"
                type="text"
                required
                placeholder="Jhelum"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full py-2.5 px-3.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-gold-500/20 focus:border-gold-500"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="property-address"
              className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1"
            >
              Complete Address <span className="text-slate-400 font-normal normal-case">(Optional)</span>
            </label>
            <input
              id="property-address"
              type="text"
              placeholder="e.g. House 14, Street 3, Block B, Citi Housing Scheme, Jhelum, Punjab"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full py-2.5 px-3.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-gold-500/20 focus:border-gold-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="property-google-maps-url"
                className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1"
              >
                Google Maps URL <span className="text-slate-400 font-normal normal-case">(Optional)</span>
              </label>
              <input
                id="property-google-maps-url"
                type="url"
                placeholder="https://www.google.com/maps/place/..."
                value={googleMapsUrl}
                onChange={(e) => handleGoogleMapsUrlChange(e.target.value)}
                className="w-full py-2.5 px-3.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-gold-500/20 focus:border-gold-500"
              />
            </div>

            <div>
              <label
                htmlFor="property-latitude"
                className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1"
              >
                Latitude <span className="text-slate-400 font-normal normal-case">(Optional)</span>
              </label>
              <input
                id="property-latitude"
                type="number"
                step="any"
                min="-90"
                max="90"
                placeholder="e.g. 32.9331"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                className="w-full py-2.5 px-3.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-gold-500/20 focus:border-gold-500"
              />
            </div>

            <div>
              <label
                htmlFor="property-longitude"
                className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1"
              >
                Longitude <span className="text-slate-400 font-normal normal-case">(Optional)</span>
              </label>
              <input
                id="property-longitude"
                type="number"
                step="any"
                min="-180"
                max="180"
                placeholder="e.g. 73.7264"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                className="w-full py-2.5 px-3.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-gold-500/20 focus:border-gold-500"
              />
            </div>
          </div>

          {isShortGoogleMapsUrl(googleMapsUrl) && (!latitude.trim() || !longitude.trim()) && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] leading-relaxed">
              Shortened Google Maps links open externally, but cannot be embedded directly in a map frame. Add <strong>Latitude</strong> and <strong>Longitude</strong> (or paste the full Google Maps URL from your browser address bar) to display an interactive map preview.
            </div>
          )}

          {(() => {
            const previewEmbedUrl = getGoogleMapsEmbedUrl({
              google_maps_url: googleMapsUrl.trim() || null,
              latitude: parseCoordinate(latitude),
              longitude: parseCoordinate(longitude),
            });
            const previewExternalUrl = getGoogleMapsExternalUrl({
              google_maps_url: googleMapsUrl.trim() || null,
              latitude: parseCoordinate(latitude),
              longitude: parseCoordinate(longitude),
            });

            if (!previewEmbedUrl) return null;

            return (
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-slate-600 uppercase tracking-wide">
                    Live Map Preview
                  </span>
                  {previewExternalUrl && (
                    <a
                      href={previewExternalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-gold-700 hover:text-gold-600"
                    >
                      <span>Verify in Google Maps</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                <div className="rounded-xl overflow-hidden border border-slate-200 bg-white h-48">
                  <iframe
                    title="Admin Property Location Preview"
                    src={previewEmbedUrl}
                    className="w-full h-full border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              </div>
            );
          })()}
        </div>

        {/* Area, Area Unit, Price */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
              Area Numeric <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              required
              step="any"
              placeholder="5"
              value={area}
              onChange={(e) => setArea(e.target.value === '' ? '' : Number(e.target.value))}
              className="w-full py-2.5 px-3.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-gold-500/20 focus:border-gold-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
              Area Unit <span className="text-rose-500">*</span>
            </label>
            <select
              value={areaUnit}
              onChange={(e) => setAreaUnit(e.target.value)}
              className="w-full py-2.5 px-3 text-xs rounded-xl border border-slate-200 bg-slate-50 font-semibold focus:outline-none"
            >
              <option value="Marla">Marla</option>
              <option value="Kanal">Kanal</option>
              <option value="Square Feet">Square Feet</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
              Price (PKR) <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              required
              placeholder="13500000"
              value={price}
              onChange={(e) => setPrice(e.target.value === '' ? '' : Number(e.target.value))}
              className="w-full py-2.5 px-3.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-gold-500/20 focus:border-gold-500"
            />
          </div>
        </div>

        {/* Bedrooms & Bathrooms */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
              Bedrooms (0 for plots/shops)
            </label>
            <input
              type="number"
              placeholder="3"
              value={bedrooms}
              onChange={(e) => setBedrooms(e.target.value === '' ? '' : Number(e.target.value))}
              className="w-full py-2.5 px-3.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-gold-500/20 focus:border-gold-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
              Bathrooms
            </label>
            <input
              type="number"
              placeholder="3"
              value={bathrooms}
              onChange={(e) => setBathrooms(e.target.value === '' ? '' : Number(e.target.value))}
              className="w-full py-2.5 px-3.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-gold-500/20 focus:border-gold-500"
            />
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
            Detailed Description <span className="text-rose-500">*</span>
          </label>
          <textarea
            rows={4}
            required
            placeholder="Write comprehensive property details, construction quality, woodwork, location highlights..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full p-3.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-gold-500/20 focus:border-gold-500"
          />
        </div>

        {/* Features list */}
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
            Features & Amenities (Comma Separated)
          </label>
          <input
            type="text"
            placeholder="e.g. Double Storey, Ash Wood Doors, Modular Kitchen, 24/7 Security"
            value={featuresInput}
            onChange={(e) => setFeaturesInput(e.target.value)}
            className="w-full py-2.5 px-3.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-gold-500/20 focus:border-gold-500"
          />
        </div>

        {/* Image URL */}
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
            Cover Image URL (Direct HTTPS link)
          </label>
          <input
            type="url"
            placeholder="https://images.unsplash.com/..."
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            className="w-full py-2.5 px-3.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-gold-500/20 focus:border-gold-500"
          />
        </div>

        {/* Dealer Contact Info */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
              Authorized Dealer Name
            </label>
            <input
              type="text"
              placeholder="e.g. Malik Tariq Mehmood"
              value={dealerName}
              onChange={(e) => setDealerName(e.target.value)}
              className="w-full py-2.5 px-3.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-gold-500/20 focus:border-gold-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
              Dealer Phone Number
            </label>
            <input
              type="text"
              placeholder={OFFICIAL_WHATSAPP_DISPLAY}
              value={dealerPhone}
              onChange={(e) => setDealerPhone(e.target.value)}
              className="w-full py-2.5 px-3.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-gold-500/20 focus:border-gold-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
              Dealer WhatsApp (International)
            </label>
            <input
              type="text"
              placeholder={`+${OFFICIAL_WHATSAPP_NUMBER}`}
              value={dealerWhatsapp}
              onChange={(e) => setDealerWhatsapp(e.target.value)}
              className="w-full py-2.5 px-3.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-gold-500/20 focus:border-gold-500"
            />
          </div>
        </div>

        {/* Submit Button */}
        <div className="pt-4 flex items-center justify-end gap-3">
          <Link
            to="/admin/properties"
            className="px-5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 transition"
          >
            Cancel
          </Link>

          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-400 text-navy-950 font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-md transition disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-navy-950" />
                <span>Saving to Supabase...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>{isEditing ? 'Save Changes' : 'Create Property'}</span>
              </>
            )}
          </button>
        </div>

      </form>
    </div>
  );
};
