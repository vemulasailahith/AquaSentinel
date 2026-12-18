import React, { useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { api, localNow } from './api';
import { Field, Form, Notice } from './components';
import { GeoMap } from './maps';
import { ImagePicker } from './media';
import { categories, priorities, uploadMedia, validCoordinates, missingFeature } from './services';

export default function ReportForm() {
  const { caps, notify } = useOutletContext(), navigate = useNavigate();
  const [coordinates, setCoordinates] = useState({ latitude: '', longitude: '' }), [file, setFile] = useState(null), [createdId, setCreatedId] = useState(null);
  return <section className="panel page-form"><h2>Report a water issue</h2><p className="muted">Tell your local team what you noticed. A precise location helps them respond.</p>{createdId && <Notice warning>Report AQ-{createdId} was saved. Its photo upload has not completed. Retry below to upload without creating a second report, or open the report from My reports.</Notice>}<Form submit={createdId ? 'Retry photo upload' : 'Submit report'} onSave={async values => {
    if (!createdId && !values.address.trim() && !validCoordinates(coordinates.latitude, coordinates.longitude)) throw new Error('Add an address or a complete, valid coordinate pair.');
    if (!createdId && (coordinates.latitude === '') !== (coordinates.longitude === '')) throw new Error('Latitude and longitude must be entered together.');
    let id = createdId;
    if (!id) {
      const payload = { category: values.category, description: values.description.trim(), address: values.address.trim(), latitude: coordinates.latitude === '' ? null : Number(coordinates.latitude), longitude: coordinates.longitude === '' ? null : Number(coordinates.longitude), observedAt: values.observedAt || null };
      if (values.estimatedSeverity) payload.estimatedSeverity = values.estimatedSeverity;
      id = (await api.post('/issues', payload)).data.id; setCreatedId(id);
    }
    if (file) await uploadMedia(id, file);
    notify('Report submitted. Thank you for looking out for your community.'); navigate(`/reporter/issues/${id}`);
  }}><fieldset disabled={Boolean(createdId)}><Field title="Issue category"><select className="form-select" name="category" required defaultValue=""><option value="">Choose a category</option>{categories.map(value => <option key={value}>{value}</option>)}</select></Field><Field title="What’s happening?"><textarea className="form-control" name="description" required rows={4} maxLength={10000} placeholder="Describe the leak, damage, or overflow…"/></Field><Field title="Estimated severity (optional)" hint={caps.severity ? 'Your estimate helps with review. Only a coordinator can set official priority.' : 'Severity estimates are not yet accepted by the connected service.'}><select className="form-select" name="estimatedSeverity" defaultValue="" disabled={!caps.severity}><option value="">No estimate</option>{priorities.map(p => <option key={p}>{p}</option>)}</select></Field><GeoMap value={coordinates} onChange={setCoordinates} tiles={caps.mapTiles}/><Field title="Address or landmark" name="address" maxLength={255} hint="An address or a complete coordinate pair is required."/><div className="row g-3"><div className="col-sm-6"><Field title="Latitude" type="number" step="any" min={-90} max={90} value={coordinates.latitude} onChange={e => setCoordinates({ ...coordinates, latitude: e.target.value })}/></div><div className="col-sm-6"><Field title="Longitude" type="number" step="any" min={-180} max={180} value={coordinates.longitude} onChange={e => setCoordinates({ ...coordinates, longitude: e.target.value })}/></div></div><Field title="When did you notice it? (optional)" name="observedAt" type="datetime-local" max={localNow()}/></fieldset><ImagePicker disabled={!caps.media} onChange={setFile}/>{!caps.media && <p className="field-help">{missingFeature('Photo uploads')} You can submit a report without a photo.</p>}</Form></section>;
}
