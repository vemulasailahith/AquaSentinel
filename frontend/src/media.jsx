import React, { useEffect, useState } from 'react';
import { api } from './api';
import { Field, Notice, Resource, useResource } from './components';
import { EvidenceLink } from './maps';
import { missingFeature, validateImage } from './services';

export function ImagePicker({ title = 'Issue photo (optional)', onChange, disabled = false, required = false }) {
  const [file, setFile] = useState(null), [preview, setPreview] = useState(''), [error, setError] = useState('');
  useEffect(() => {
    if (!file) { setPreview(''); return; }
    const url = URL.createObjectURL(file); setPreview(url); return () => URL.revokeObjectURL(url);
  }, [file]);
  return <div><Field title={title} hint="JPEG, PNG, or WebP. Maximum 5 MB per image."><input className="form-control" type="file" accept="image/jpeg,image/png,image/webp" disabled={disabled} required={required} onChange={e => {
    const selected = e.target.files[0]; setError('');
    try { validateImage(selected); setFile(selected || null); onChange(selected || null); }
    catch (err) { setError(err.message); setFile(null); onChange(null); e.target.value = ''; }
  }}/></Field><Notice>{error}</Notice>{preview && <figure className="image-preview"><img src={preview} alt="Selected upload preview"/><figcaption>{file.name}</figcaption></figure>}</div>;
}
function SecureImage({ media }) {
  const state = useResource(async signal => {
    const response = await api.get(`/media/${media.id}/content`, { responseType: 'blob', signal });
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(response.data.type)) throw new Error('This attachment is not a supported image.');
    return response.data;
  }, [media.id]);
  const [url, setUrl] = useState('');
  useEffect(() => { if (!state.data) return; const value = URL.createObjectURL(state.data); setUrl(value); return () => URL.revokeObjectURL(value); }, [state.data]);
  return <figure><Resource state={state}>{() => <img className="stored-image" src={url} alt={media.originalName || 'Report evidence'}/>}</Resource><figcaption>{media.originalName || 'Evidence image'}</figcaption></figure>;
}
export function MediaGallery({ issueId, supported }) {
  const state = useResource(async signal => supported ? (await api.get(`/issues/${issueId}/media`, { signal })).data : [], [issueId, supported]);
  if (!supported) return <p className="muted">{missingFeature('Stored photo attachments')}</p>;
  return <Resource state={state}>{data => <div className="media-gallery">{(data.content || data).length ? (data.content || data).map(media => <SecureImage key={media.id} media={media}/>) : <p className="muted">No photos have been attached.</p>}</div>}</Resource>;
}
