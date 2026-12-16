'use client';

import React, { useEffect, useState } from 'react';
import { Spinner } from '@/components/Loading';

interface GalleryImageUploadFieldProps {
  initialUrl?: string;
  name?: string;
  /** Told when an upload starts and ends, so the form is not saved without the new photo. */
  onUploadingChange?: (uploading: boolean) => void;
}

export function GalleryImageUploadField({ initialUrl = '', name = 'imageUrl', onUploadingChange }: GalleryImageUploadFieldProps) {
  const [imageUrl, setImageUrl] = useState<string>(initialUrl);
  const [previewUrl, setPreviewUrl] = useState<string>(initialUrl);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [showManualUrl, setShowManualUrl] = useState<boolean>(false);

  useEffect(() => {
    onUploadingChange?.(isUploading);
    return () => onUploadingChange?.(false);
  }, [isUploading, onUploadingChange]);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setStatusMessage('Uploading image to storage...');
    setPreviewUrl(URL.createObjectURL(file));

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      });

      const data = await res.json();
      if (data.success && data.url) {
        setImageUrl(data.url);
        setPreviewUrl(data.url);
        setStatusMessage('✓ Image saved successfully!');
      } else {
        throw new Error(data.error || 'Failed to upload image');
      }
    } catch (err: any) {
      console.error('Gallery image upload error:', err);
      setStatusMessage(`Upload failed: ${err.message || 'Please try again'}`);
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemovePhoto = () => {
    setImageUrl('');
    setPreviewUrl('');
    setStatusMessage('');
  };

  return (
    <div className="field span-2">
      <span className="field-name">Gallery Photo</span>
      {/* Puts the photo's address into the submitted form. */}
      <input type="hidden" name={name} value={imageUrl} />

      <div className="photo-field">
        <div className="photo-preview wide">
          {previewUrl ? <img src={previewUrl} alt="Preview" /> : <span>No photo yet</span>}
          {isUploading && (
            <div className="photo-uploading">
              <Spinner />
              Uploading…
            </div>
          )}
        </div>

        <div className="photo-controls">
          <div className="photo-buttons">
            <label className="button button-small" aria-disabled={isUploading}>
              {imageUrl ? 'Change photo' : 'Choose a photo'}
              <input
                className="visually-hidden"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                onChange={handleFileSelect}
                disabled={isUploading}
              />
            </label>
            {imageUrl && (
              <button type="button" className="button button-small button-outline" onClick={handleRemovePhoto} disabled={isUploading}>
                Remove
              </button>
            )}
            <button type="button" className="button button-small button-outline" aria-expanded={showManualUrl} onClick={() => setShowManualUrl(!showManualUrl)}>
              Use a web address
            </button>
          </div>

          {statusMessage && (
            <small role="status" className={statusMessage.startsWith('✓') ? 'photo-saved' : statusMessage.includes('failed') ? 'field-error' : ''}>
              {statusMessage}
            </small>
          )}

          {showManualUrl && (
            <input
              className="input"
              type="url"
              aria-label="Web address of the photo"
              placeholder="https://example.com/photo.jpg"
              value={imageUrl}
              onChange={(e) => {
                setImageUrl(e.target.value);
                setPreviewUrl(e.target.value);
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
