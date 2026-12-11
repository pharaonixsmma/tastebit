import {
  INITIAL_MENU_CATEGORIES,
  INITIAL_MENU_ITEMS,
  INITIAL_NFC_TAGS,
  INITIAL_ORDERS,
  INITIAL_SETTINGS,
  INITIAL_VENUES,
} from './seed-data';
import { getSupabaseServerClient } from './supabase';
import { matchesTableCode } from './utils';
import type { MenuCategory, MenuItem, NfcTag, Order, OrderStatus, Venue, WorkspaceSettings } from './types';

// In-memory demo store for server API routes when Supabase env vars are not configured
const globalStore = globalThis as unknown as {
  __tapbiteServerState?: {
    venues: Venue[];
    tags: NfcTag[];
    categories: MenuCategory[];
    items: MenuItem[];
    orders: Order[];
    settings: WorkspaceSettings;
  };
};

function getDemoState() {
  if (!globalStore.__tapbiteServerState) {
    globalStore.__tapbiteServerState = {
      venues: [...INITIAL_VENUES],
      tags: [...INITIAL_NFC_TAGS],
      categories: [...INITIAL_MENU_CATEGORIES],
      items: [...INITIAL_MENU_ITEMS],
      orders: [...INITIAL_ORDERS],
      settings: { ...INITIAL_SETTINGS },
    };
  }
  return globalStore.__tapbiteServerState;
}

function mapSupabaseMenuPayload(
  tagRow: Record<string, unknown>,
  venueRow: Record<string, unknown>,
  catRows: Array<Record<string, unknown>> | null,
  itemRows: Array<Record<string, unknown>> | null
) {
  return {
    source: 'supabase' as const,
    tag: {
      id: String(tagRow.id),
      uid: String(tagRow.uid),
      venueId: String(tagRow.venue_id),
      tableLabel: String(tagRow.table_label),
      cardType: tagRow.card_type as NfcTag['cardType'],
      actionType: tagRow.action_type as NfcTag['actionType'],
      customUrl: tagRow.custom_url ? String(tagRow.custom_url) : undefined,
      status: tagRow.status as NfcTag['status'],
      tapsToday: Number(tagRow.taps_today || 0),
      totalTaps: Number(tagRow.total_taps || 0),
      lastTappedAt: String(tagRow.last_tapped_at || new Date().toISOString()),
    } satisfies NfcTag,
    venue: {
      id: String(venueRow.id),
      ownerEmail: String(venueRow.owner_email),
      name: String(venueRow.name),
      slug: String(venueRow.slug),
      city: String(venueRow.city),
      address: String(venueRow.address),
      wifiSsid: String(venueRow.wifi_ssid || ''),
      wifiPassword: String(venueRow.wifi_password || ''),
      googleReviewUrl: String(venueRow.google_review_url || ''),
      isActive: Boolean(venueRow.is_active),
      createdAt: String(venueRow.created_at),
    } satisfies Venue,
    categories: (catRows || []).map((c) => ({
      id: String(c.id),
      venueId: String(c.venue_id),
      name: String(c.name),
      sortOrder: Number(c.sort_order || 0),
    })),
    items: (itemRows || []).map((i) => ({
      id: String(i.id),
      venueId: String(i.venue_id),
      categoryId: String(i.category_id),
      name: String(i.name),
      description: String(i.description || ''),
      priceInr: Number(i.price_inr || 0),
      isVeg: Boolean(i.is_veg),
      isAvailable: Boolean(i.is_available),
      isBestseller: Boolean(i.is_bestseller),
      spiceLevel: i.spice_level as MenuItem['spiceLevel'],
      prepMinutes: Number(i.prep_minutes || 0),
    })),
  };
}

export async function getMenuPayloadByNfcUid(nfcUid: string) {
  const supabase = getSupabaseServerClient();
  if (supabase) {
    const { data: tagRow } = await supabase
      .from('nfc_tags')
      .select('*')
      .ilike('uid', nfcUid)
      .maybeSingle();

    if (tagRow) {
      const [{ data: venueRow }, { data: catRows }, { data: itemRows }] = await Promise.all([
        supabase.from('venues').select('*').eq('id', tagRow.venue_id).maybeSingle(),
        supabase.from('menu_categories').select('*').order('sort_order', { ascending: true }),
        supabase.from('menu_items').select('*').eq('is_available', true),
      ]);

      if (venueRow) {
        return mapSupabaseMenuPayload(tagRow, venueRow, catRows, itemRows);
      }
    }
  }

  const state = getDemoState();
  const tag = state.tags.find((t) => t.uid.toLowerCase() === nfcUid.toLowerCase());
  if (!tag) return null;
  const venue = state.venues.find((v) => v.id === tag.venueId) || state.venues[0];

  return {
    source: 'demo' as const,
    tag,
    venue,
    categories: state.categories,
    items: state.items.filter((i) => i.isAvailable),
  };
}

export async function getMenuPayloadByVenueAndTable(venueSlug: string, tableCode: string) {
  const supabase = getSupabaseServerClient();
  if (supabase) {
    const { data: venueRow } = await supabase
      .from('venues')
      .select('*')
      .ilike('slug', venueSlug)
      .maybeSingle();

    if (venueRow) {
      const [{ data: tagRows }, { data: catRows }, { data: itemRows }] = await Promise.all([
        supabase.from('nfc_tags').select('*').eq('venue_id', venueRow.id),
        supabase.from('menu_categories').select('*').order('sort_order', { ascending: true }),
        supabase.from('menu_items').select('*').eq('is_available', true),
      ]);

      const tagRow = (tagRows || []).find((row) =>
        matchesTableCode(
          { tableLabel: String(row.table_label || ''), uid: String(row.uid || '') },
          tableCode
        )
      );

      if (tagRow) {
        return mapSupabaseMenuPayload(tagRow, venueRow, catRows, itemRows);
      }
    }
  }

  const state = getDemoState();
  const venue = state.venues.find((v) => v.slug.toLowerCase() === venueSlug.toLowerCase());
  if (!venue) return null;

  const tag = state.tags.find(
    (t) => t.venueId === venue.id && matchesTableCode(t, tableCode)
  );
  if (!tag) return null;

  return {
    source: 'demo' as const,
    tag,
    venue,
    categories: state.categories,
    items: state.items.filter((i) => i.isAvailable),
  };
}

export async function listOrdersServer(venueId?: string) {
  const supabase = getSupabaseServerClient();
  if (supabase) {
    let query = supabase
      .from('orders')
      .select('*, order_items(*), venues(name)')
      .order('created_at', { ascending: false })
      .limit(50);

    if (venueId && venueId !== 'all') {
      query = query.eq('venue_id', venueId);
    }

    const { data, error } = await query;
    if (!error && data) {
      return data.map((row) => ({
        id: row.id,
        orderNumber: row.order_number,
        venueId: row.venue_id,
        venueName: (row.venues as { name?: string } | null)?.name || 'Café Venue',
        nfcUid: row.nfc_uid,
        tableLabel: row.table_label,
        customerName: row.customer_name,
        customerPhone: row.customer_phone,
        notes: row.notes || undefined,
        subtotalInr: row.subtotal_inr,
        gstInr: row.gst_inr,
        totalInr: row.total_inr,
        status: row.status as OrderStatus,
        razorpayOrderId: row.razorpay_order_id || '',
        razorpayPaymentId: row.razorpay_payment_id || '',
        paymentMethod: 'upi' as const,
        createdAt: row.created_at,
        items: ((row.order_items as Array<Record<string, unknown>>) || []).map((oi) => ({
          id: String(oi.id),
          menuItemId: String(oi.menu_item_id || ''),
          itemName: String(oi.item_name),
          quantity: Number(oi.quantity),
          unitPriceInr: Number(oi.unit_price_inr),
          lineTotalInr: Number(oi.line_total_inr),
        })),
      })) satisfies Order[];
    }
  }

  const state = getDemoState();
  if (venueId && venueId !== 'all') {
    return state.orders.filter((o) => o.venueId === venueId);
  }
  return state.orders;
}

export async function createOrderServer(order: Order) {
  const supabase = getSupabaseServerClient();
  if (supabase) {
    const { data: insertedOrder, error } = await supabase
      .from('orders')
      .insert({
        order_number: order.orderNumber,
        venue_id: order.venueId,
        nfc_uid: order.nfcUid,
        table_label: order.tableLabel,
        customer_name: order.customerName,
        customer_phone: order.customerPhone,
        notes: order.notes || null,
        subtotal_inr: order.subtotalInr,
        gst_inr: order.gstInr,
        total_inr: order.totalInr,
        status: order.status,
        razorpay_order_id: order.razorpayOrderId,
        razorpay_payment_id: order.razorpayPaymentId,
      })
      .select()
      .single();

    if (!error && insertedOrder) {
      if (order.items.length > 0) {
        await supabase.from('order_items').insert(
          order.items.map((item) => ({
            order_id: insertedOrder.id,
            menu_item_id: item.menuItemId.startsWith('item-') ? null : item.menuItemId,
            item_name: item.itemName,
            quantity: item.quantity,
            unit_price_inr: item.unitPriceInr,
            line_total_inr: item.lineTotalInr,
          }))
        );
      }

      await supabase.from('razorpay_payments').insert({
        order_id: insertedOrder.id,
        razorpay_order_id: order.razorpayOrderId,
        razorpay_payment_id: order.razorpayPaymentId,
        amount_paise: order.totalInr * 100,
        currency: 'INR',
        method: order.paymentMethod,
        status: 'captured',
      });

      return { ...order, id: insertedOrder.id };
    }
  }

  const state = getDemoState();
  state.orders = [order, ...state.orders];
  return order;
}

export async function updateOrderStatusServer(orderId: string, status: OrderStatus) {
  const supabase = getSupabaseServerClient();
  if (supabase) {
    const { error } = await supabase
      .from('orders')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', orderId);
    if (!error) return true;
  }

  const state = getDemoState();
  state.orders = state.orders.map((o) => (o.id === orderId ? { ...o, status } : o));
  return true;
}

export function getServerSettings(): WorkspaceSettings {
  return getDemoState().settings;
}

export function updateServerSettings(patch: Partial<WorkspaceSettings>): WorkspaceSettings {
  const state = getDemoState();
  state.settings = { ...state.settings, ...patch };
  return state.settings;
}
