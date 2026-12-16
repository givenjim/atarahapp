// Preloaded into the API process for the load test (`node -r ./fake-daraja.cjs`). Stands in for Safaricom Daraja, which has
// no credentials here: M-Pesa calls answer instantly and locally, everything else passes through. LOCAL MEASUREMENT ONLY.
const real = global.fetch;
let seq = 0;
const json = (status, body) => Promise.resolve(new Response(JSON.stringify(body), { status }));
global.fetch = (url, init) => {
  const u = String(url);
  if (!u.includes('safaricom.co.ke')) return real(url, init);
  if (u.includes('/oauth/v1/generate')) return json(200, { access_token: 't', expires_in: '3599' });
  if (u.includes('/stkpush/v1/processrequest')) {
    seq += 1;
    return json(200, {
      MerchantRequestID: `mr_${seq}`,
      CheckoutRequestID: `ws_CO_LOAD_${Date.now()}_${seq}`,
      ResponseCode: '0',
    });
  }
  if (u.includes('/stkpushquery/v1/query'))
    return json(500, { errorCode: '500.001.1001', errorMessage: 'The transaction is being processed' });
  return json(404, {});
};
