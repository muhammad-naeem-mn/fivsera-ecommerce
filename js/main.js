(function(){
  'use strict';
  const $ = (s, r=document) => r.querySelector(s);
  const $$ = (s, r=document) => Array.from(r.querySelectorAll(s));
  const money = n => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(Number(n)||0);
  const getProduct = id => (window.PRODUCTS||[]).find(p=>p.id===id);
  // GA4 ecommerce DataLayer helpers. Never include customer form fields or payment credentials.
  window.dataLayer = window.dataLayer || [];
  const gaItem = (product, quantity=1) => ({
    item_id: product.id,
    item_name: product.name,
    item_brand: product.brand,
    item_category: product.category,
    price: Number(product.price),
    quantity: Number(quantity) || 1
  });
  const pushEvent = (eventName, ecommerce, extra={}) => {
    window.dataLayer.push({ ecommerce: null });
    window.dataLayer.push({ event: eventName, ...extra, ...(ecommerce ? { ecommerce } : {}) });
  };
  const cartItems = cart => cart.map(row => gaItem(getProduct(row.id), row.qty)).filter(Boolean);
  const cartValue = cart => cart.reduce((sum,row)=>sum+getProduct(row.id).price*row.qty,0);
  const storage = {
    get(key, fallback){try{const v=localStorage.getItem(key);return v===null?fallback:JSON.parse(v)}catch(e){return fallback}},
    set(key, value){try{localStorage.setItem(key,JSON.stringify(value))}catch(e){}}
  };
  const cartKey='fivsera_cart_v1';
  const readCart=()=>{const c=storage.get(cartKey,[]);return Array.isArray(c)?c.filter(x=>getProduct(x.id)&&Number.isInteger(x.qty)&&x.qty>0):[]};
  const writeCart=c=>{storage.set(cartKey,c);updateCartCount()};
  const cartCount=()=>readCart().reduce((n,x)=>n+x.qty,0);
  function updateCartCount(){ $$('[data-cart-count]').forEach(el=>el.textContent=cartCount()); }
  function addToCart(id,qty=1){
    if(!getProduct(id)) return;
    const cart=readCart(), found=cart.find(x=>x.id===id);
    if(found) found.qty+=qty; else cart.push({id,qty});
    writeCart(cart);
    const product=getProduct(id);
    pushEvent('add_to_cart',{currency:'USD',value:product.price*qty,items:[gaItem(product,qty)]});
    announce('Added to cart.');
  }
  function toggleWishlist(id){
    if(!getProduct(id)) return;
    let saved=storage.get('fivsera_wishlist',[]);
    if(!Array.isArray(saved))saved=[];
    const exists=saved.includes(id);
    saved=exists?saved.filter(x=>x!==id):[...saved,id];
    storage.set('fivsera_wishlist',saved);
    if(!exists){const product=getProduct(id);pushEvent('add_to_wishlist',{currency:'USD',value:product.price,items:[gaItem(product,1)]});}
    announce(exists?'Removed from wishlist.':'Saved to wishlist.');
    renderWishlist();
  }
  function renderWishlist(){
    const grid=$('#wishlist-products');if(!grid)return;
    const saved=storage.get('fivsera_wishlist',[]);
    const list=(Array.isArray(saved)?saved:[]).map(getProduct).filter(Boolean);
    renderGrid(grid,list);
    const empty=$('#wishlist-empty');if(empty)empty.hidden=list.length!==0;
  }
  function announce(msg){
    let el=$('#site-announcement');
    if(!el){el=document.createElement('div');el.id='site-announcement';el.setAttribute('role','status');el.className='notice';el.style.position='fixed';el.style.top='86px';el.style.right='14px';el.style.zIndex='60';el.style.maxWidth='300px';document.body.appendChild(el)}
    el.textContent=msg;el.hidden=false;window.clearTimeout(announce.timer);announce.timer=window.setTimeout(()=>{el.hidden=true},2400);
  }
  function card(p){
    return `<article class="product-card" data-product-id="${p.id}">
      <a href="product.html?id=${encodeURIComponent(p.id)}" aria-label="View ${p.name}">
        <div class="product-art"><div class="shape" style="--swatch:${p.swatch}">${p.id.slice(0,2)}</div></div>
      </a><div class="product-info"><span class="product-cat">${p.category}</span><h3><a href="product.html?id=${encodeURIComponent(p.id)}">${p.name}</a></h3><p>${p.brand}</p><div class="price-row"><span class="price">${money(p.price)}</span></div><div class="product-actions"><a class="btn secondary small" href="product.html?id=${encodeURIComponent(p.id)}">Details</a><button class="btn small" type="button" data-add-to-cart="${p.id}">Add to cart</button></div><button class="btn ghost small" style="margin-top:8px" type="button" data-wishlist="${p.id}">♡ Save to wishlist</button></div></article>`;
  }
  function renderGrid(el, list){
    if(!el)return;
    const limit=Number(el.dataset.limit)||0;
    const items=limit?list.slice(0,limit):list;
    el.innerHTML=items.map(card).join('');
  }
  function initShop(){
    const grid=$('#shop-products'); if(!grid)return;
    const search=$('#product-search'), category=$('#category-filter'), sort=$('#sort-products'), count=$('#product-result-count');
    const params=new URLSearchParams(location.search);
    if(params.get('category'))category.value=params.get('category');
    if(params.get('q'))search.value=params.get('q');
    let lastListSignature='';
    let lastSearchTerm='';
    function apply(){
      let list=(window.PRODUCTS||[]).slice();
      const q=search.value.trim().toLowerCase();
      if(q)list=list.filter(p=>(p.name+' '+p.brand+' '+p.category+' '+p.id).toLowerCase().includes(q));
      if(category.value)list=list.filter(p=>p.categorySlug===category.value);
      if(sort.value==='price-low')list.sort((a,b)=>a.price-b.price);
      if(sort.value==='price-high')list.sort((a,b)=>b.price-a.price);
      if(sort.value==='name')list.sort((a,b)=>a.name.localeCompare(b.name));
      renderGrid(grid,list);count.textContent=`${list.length} product${list.length===1?'':'s'}`;
      $('#no-products').hidden=list.length!==0;
      const signature=list.map(p=>p.id).join('|');
      if(signature!==lastListSignature){
        lastListSignature=signature;
        if(list.length)pushEvent('view_item_list',{item_list_id:category.value||'all_products',item_list_name:category.value||'All products',items:list.map(p=>gaItem(p,1))});
      }
    }
    [search,category,sort].forEach(el=>el.addEventListener('input',apply));
    const trackSearch=()=>{const term=search.value.trim();if(term && term.toLowerCase()!==lastSearchTerm){lastSearchTerm=term.toLowerCase();pushEvent('search',null,{search_term:term});}};
    search.addEventListener('change',trackSearch);
    search.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();trackSearch();}});
    $('#clear-filters')?.addEventListener('click',()=>{search.value='';category.value='';sort.value='featured';apply()});
    apply();
  }
  function initProduct(){
    const root=$('#product-detail-root');if(!root)return;
    const id=new URLSearchParams(location.search).get('id'),p=getProduct(id);
    if(!p){root.innerHTML='<div class="empty-state"><div class="emoji">⌕</div><h2>Product not found</h2><p class="muted">This product link may be incorrect.</p><a class="btn" href="shop.html">Back to shop</a></div>';return;}
    $('#product-breadcrumb').textContent=p.name;
    pushEvent('view_item',{currency:'USD',value:Number(p.price),items:[gaItem(p,1)]});
    root.innerHTML=`<div class="product-detail"><div class="detail-art" style="--swatch:${p.swatch}"><div class="shape">${p.id.slice(0,2)}</div></div><div class="detail-copy"><div class="eyebrow">${p.category} · ${p.brand}</div><h1>${p.name}</h1><div class="price">${money(p.price)}</div><p class="muted">${p.description}</p><div class="notice">Sample product · Demo inventory · No real order fulfillment</div><h3 style="font-family:Manrope;margin-top:24px">Product details</h3><p class="muted">Product ID: <strong>${p.id}</strong><br>Brand: ${p.brand}<br>Category: ${p.category}<br>Availability: In stock (demo)</p><div class="form-field" style="max-width:120px;margin:20px 0"><label for="product-qty">Quantity</label><input class="field" id="product-qty" type="number" min="1" max="10" value="1"></div><button class="btn" type="button" id="detail-add" data-add-to-cart="${p.id}">Add to cart</button> <a class="btn secondary" href="cart.html">View cart</a></div></div>`;
    const related=(window.PRODUCTS||[]).filter(x=>x.categorySlug===p.categorySlug&&x.id!==p.id);
    renderGrid($('#related-products'),related);
    storage.set('fivsera_recent',[p.id,...storage.get('fivsera_recent',[]).filter(x=>x!==p.id)].slice(0,8));
  }
  function totals(cart){
    const subtotal=cart.reduce((sum,item)=>sum+getProduct(item.id).price*item.qty,0);
    const shipping=subtotal===0||subtotal>=100?0:7.5;
    return {subtotal,shipping,total:subtotal+shipping};
  }
  function summaryHTML(t){return `<div class="summary-line"><span>Subtotal</span><strong>${money(t.subtotal)}</strong></div><div class="summary-line"><span>Shipping</span><strong>${t.shipping===0?'Free':money(t.shipping)}</strong></div><div class="summary-line total"><span>Total</span><strong>${money(t.total)}</strong></div>`}
  function initCart(){
    const root=$('#cart-root');if(!root)return;
    function render(){
      const cart=readCart();
      if(!cart.length){root.innerHTML='<div class="empty-state"><div class="emoji">🛍</div><h2>Your cart is empty</h2><p class="muted">Explore the collection and add a few sample products.</p><a class="btn" href="shop.html">Browse products</a></div>';return;}
      const t=totals(cart);
      if(!render.viewCartSent){pushEvent('view_cart',{currency:'USD',value:t.subtotal,items:cartItems(cart)});render.viewCartSent=true;}
      root.innerHTML=`<div class="layout-two"><div class="panel"><h2>Your items (${cartCount()})</h2>${cart.map(item=>{const p=getProduct(item.id);return `<div class="cart-row"><div class="mini-art" style="--swatch:${p.swatch};background:${p.swatch}">${p.id.slice(0,2)}</div><div><strong>${p.name}</strong><div class="form-help">${p.category} · ${money(p.price)} each</div><button class="text-link" style="border:0;background:none;padding:5px 0;cursor:pointer" data-remove="${p.id}">Remove</button></div><div class="qty"><button type="button" aria-label="Decrease ${p.name}" data-qty="${p.id}" data-delta="-1">−</button><strong>${item.qty}</strong><button type="button" aria-label="Increase ${p.name}" data-qty="${p.id}" data-delta="1">+</button></div><strong class="line-total">${money(p.price*item.qty)}</strong></div>`}).join('')}<p class="form-help">Free demo shipping on orders of $100 or more.</p></div><aside class="panel"><h2>Order summary</h2>${summaryHTML(t)}<p class="form-help">No real payment will be collected.</p><a class="btn" style="width:100%;margin-top:15px" href="checkout.html">Continue to checkout →</a><a class="btn ghost" style="width:100%;margin-top:9px" href="shop.html">Continue shopping</a></aside></div>`;
    }
    root.addEventListener('click',e=>{
      const rem=e.target.closest('[data-remove]'),qty=e.target.closest('[data-qty]');
      if(rem){const current=readCart(),removed=current.find(x=>x.id===rem.dataset.remove);if(removed){const product=getProduct(removed.id);pushEvent('remove_from_cart',{currency:'USD',value:product.price*removed.qty,items:[gaItem(product,removed.qty)]});}writeCart(current.filter(x=>x.id!==rem.dataset.remove));render()}
      if(qty){const c=readCart(),it=c.find(x=>x.id===qty.dataset.qty);if(it){const delta=Number(qty.dataset.delta),product=getProduct(it.id);if(delta>0)pushEvent('add_to_cart',{currency:'USD',value:product.price,items:[gaItem(product,1)]});else pushEvent('remove_from_cart',{currency:'USD',value:product.price,items:[gaItem(product,1)]});it.qty+=delta;writeCart(c.filter(x=>x.qty>0));render()}}
    });
    render();
  }
  function initCheckout(){
    const root=$('#checkout-root');if(!root)return;
    const cart=readCart();
    if(!cart.length){root.innerHTML='<div class="empty-state"><h2>Nothing to check out yet</h2><p class="muted">Add products to your cart first.</p><a class="btn" href="shop.html">Browse products</a></div>';return;}
    const t=totals(cart);
    pushEvent('begin_checkout',{currency:'USD',value:t.total,items:cartItems(cart)});
    root.innerHTML=`<div class="layout-two"><form class="form-card" id="checkout-form" novalidate><h2>Contact and delivery</h2><p>Use fictional information only. Fields are not transmitted anywhere.</p><div class="form-grid"><div class="form-field"><label for="co-name">Full name <span class="required">*</span></label><input class="field" id="co-name" name="name" required autocomplete="name"></div><div class="form-field"><label for="co-email">Email <span class="required">*</span></label><input class="field" id="co-email" name="email" type="email" required autocomplete="email"></div><div class="form-field full"><label for="co-address">Street address <span class="required">*</span></label><input class="field" id="co-address" name="address" required autocomplete="street-address"></div><div class="form-field"><label for="co-city">City <span class="required">*</span></label><input class="field" id="co-city" name="city" required autocomplete="address-level2"></div><div class="form-field"><label for="co-postal">Postal code <span class="required">*</span></label><input class="field" id="co-postal" name="postal" required autocomplete="postal-code"></div><div class="form-field full"><label>Shipping method</label><div class="radio-row"><label class="radio-pill"><input type="radio" name="shipping" value="standard" checked> Standard</label><label class="radio-pill"><input type="radio" name="shipping" value="express"> Express (+$12.50 demo)</label></div></div><div class="form-field full"><label>Payment simulation</label><div class="radio-row"><label class="radio-pill"><input type="radio" name="payment" value="test-card" checked> Test card (no details)</label><label class="radio-pill"><input type="radio" name="payment" value="cash-demo"> Cash on delivery (demo)</label></div><span class="form-help">Never enter card numbers or banking credentials.</span></div><div class="form-field full"><label class="radio-pill"><input type="checkbox" name="terms" required> I understand this is a simulated order.</label></div></div><div class="error-message" data-form-error role="alert">Please complete all required fields with a valid email.</div><button class="btn" type="submit" style="width:100%;margin-top:18px">Place simulated order →</button></form><aside class="panel"><h2>Order summary</h2>${cart.map(x=>`<div class="summary-line"><span>${getProduct(x.id).name} × ${x.qty}</span><strong>${money(getProduct(x.id).price*x.qty)}</strong></div>`).join('')}${summaryHTML(t)}<p class="notice" style="margin-top:15px">This is a local simulation. No payment, shipping or order service is connected.</p></aside></div>`;
    $('#checkout-form').addEventListener('change',e=>{
      if(e.target.name==='shipping'){
        const express=e.target.value==='express';
        const shipping=express?12.5:t.shipping;
        const total=t.subtotal+shipping;
        const summary=$('.panel',root);
        if(summary){const lines=summary.querySelectorAll('.summary-line');if(lines.length>=3){lines[1].innerHTML=`<span>Shipping</span><strong>${shipping===0?'Free':money(shipping)}</strong>`;lines[2].innerHTML=`<span>Total</span><strong>${money(total)}</strong>`;}}
      }
    });
    $('#checkout-form').addEventListener('submit',e=>{
      e.preventDefault();const f=e.currentTarget;
      if(!f.reportValidity()){$('[data-form-error]',f).classList.add('show');return}
      const order='FV-'+Math.random().toString(36).slice(2,8).toUpperCase();
      const paymentType=new FormData(f).get('payment') || 'test-card';
      pushEvent('add_payment_info',{currency:'USD',value:t.total,payment_type:paymentType,items:cartItems(cart)},{payment_simulation:true});
      const express=new FormData(f).get('shipping')==='express';
      const finalTotal=t.subtotal+(express?12.5:t.shipping);
      pushEvent('purchase',{transaction_id:order,currency:'USD',value:finalTotal,shipping:express?12.5:t.shipping,items:cartItems(cart)},{order_simulation:true});
      storage.set('fivsera_last_order',{reference:order,total:finalTotal,items:cart,createdAt:new Date().toISOString()});
      writeCart([]);location.href='confirmation.html?order='+encodeURIComponent(order);
    });
  }
  function initConfirmation(){
    const ref=new URLSearchParams(location.search).get('order')||'DEMO-ORDER';
    const el=$('#order-reference');if(el)el.textContent='Demo reference: '+ref;
  }
  function initForms(){
    $$('[data-demo-form]').forEach(form=>{
      form.addEventListener('submit',e=>{
        e.preventDefault();
        const error=$('[data-form-error]',form),success=$('[data-form-success]',form);
        error.classList.remove('show');success.classList.remove('show');
        if(!form.reportValidity()){error.classList.add('show');return}
        // Intentionally do not send or persist form field values.
        if(form.id==='newsletter-form')pushEvent('sign_up',null,{method:'newsletter_form'});
        form.reset();success.classList.add('show');
        success.scrollIntoView({behavior:'smooth',block:'nearest'});
      });
    });
  }
  function initConsent(){
    const banner=$('#cookie-banner');if(!banner)return;
    const saved=storage.get('fivsera_consent_demo',null);
    if(!saved)banner.classList.add('show');
    banner.addEventListener('click',e=>{
      const b=e.target.closest('[data-consent]');if(!b)return;
      let choice=b.dataset.consent;
      if(choice==='custom')choice=window.confirm('Allow optional analytics and advertising in this DEMO preference state? No tags are installed.')?'custom-allow':'necessary';
      storage.set('fivsera_consent_demo',{choice,updatedAt:new Date().toISOString()});
      banner.classList.remove('show');announce('Demo privacy preference saved.');
    });
  }
  function initNavigation(){
    const toggle=$('.menu-toggle'),nav=$('.navlinks');
    if(toggle&&nav)toggle.addEventListener('click',()=>{const open=nav.classList.toggle('open');toggle.setAttribute('aria-expanded',String(open));toggle.textContent=open?'×':'☰'});
  }
  function initGlobalClicks(){
    document.addEventListener('click',e=>{
      const productLink=e.target.closest('a[href*="product.html?id="]');
      if(productLink){
        const cardEl=productLink.closest('[data-product-id]');
        const productId=cardEl?.dataset.productId || new URL(productLink.href,location.href).searchParams.get('id');
        const product=getProduct(productId);
        if(product){const listEl=productLink.closest('#shop-products, #featured-products, #related-products');const listId=listEl?.id||'product_list';pushEvent('select_item',{item_list_id:listId,item_list_name:listId,items:[gaItem(product,1)]});}
      }
      const wish=e.target.closest('[data-wishlist]');
      if(wish){e.preventDefault();toggleWishlist(wish.dataset.wishlist);return}
      const btn=e.target.closest('[data-add-to-cart]');
      if(btn){e.preventDefault();const qtyInput=$('#product-qty');const qty=btn.id==='detail-add'&&qtyInput?Math.max(1,Math.min(10,Number(qtyInput.value)||1)):1;addToCart(btn.dataset.addToCart,qty)}
    });
  }
  document.addEventListener('DOMContentLoaded',()=>{
    updateCartCount();initNavigation();initGlobalClicks();initShop();initProduct();initCart();initCheckout();initConfirmation();initForms();initConsent();renderWishlist();
    const featured=$('#featured-products');if(featured){const featuredItems=(window.PRODUCTS||[]).slice(0,Number(featured.dataset.limit)||6);renderGrid(featured,window.PRODUCTS||[]);if(featuredItems.length)pushEvent('view_item_list',{item_list_id:'featured_products',item_list_name:'Featured products',items:featuredItems.map(p=>gaItem(p,1))});}
  });
})();


    
