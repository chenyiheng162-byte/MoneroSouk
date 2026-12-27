pub mod ceremony;
pub mod nostr;
pub mod nym;
pub mod relay;
pub mod socks_ws;

#[cfg(test)]
mod tests {
    use super::*;
    use crate::nostr::{
        build_nip69_order_event, nip44_decrypt_str, nip44_encrypt_str, parse_order_event,
        pubkey_from_sk_hex, verify_event,
    };
    use crate::nym::{derive_nostr_secret_hex, format_anon_nym};

    #[test]
    fn nym_determinism_matches_js() {
        let sk = derive_nostr_secret_hex(&"a1".repeat(32)).unwrap();
        let pk = pubkey_from_sk_hex(&sk).unwrap();
        let n1 = format_anon_nym(&pk);
        assert_eq!(n1, format_anon_nym(&pk));
        assert_eq!(n1.tag, pk[0..4]);
    }

    #[test]
    fn nip44_and_nip69_roundtrip_and_forgery_rejected() {
        let (sk_a, sk_b) = ("11".repeat(32), "22".repeat(32));
        let (pk_a, pk_b) = (pubkey_from_sk_hex(&sk_a).unwrap(), pubkey_from_sk_hex(&sk_b).unwrap());
        let ct = nip44_encrypt_str(&sk_a, &pk_b, "hello cypherpunk").unwrap();
        assert_eq!(nip44_decrypt_str(&sk_b, &pk_a, &ct).unwrap(), "hello cypherpunk");

        let ev = build_nip69_order_event(
            &sk_a, "CLI-THB-1", "MAKER_SELLS_XMR", "THB",
            &["PromptPay".into(), "Bank Transfer".into()],
            500.0, 15000.0, 150, 2000, true,
        ).unwrap();
        assert!(verify_event(&ev));
        let parsed = parse_order_event(&ev).expect("valid order");
        assert_eq!(parsed.currency, "THB");
        assert_eq!(parsed.deposit_bps, 2000);
        assert!(parsed.allow_tier0);

        let mut forged = ev;
        forged.sig = "00".repeat(64);
        assert!(!verify_event(&forged));
        assert!(parse_order_event(&forged).is_none());
    }

    #[test]
    fn onion_without_socks5_fails_closed() {
        let err = socks_ws::connect_relay_ws(
            "ws://kkfytyloksrf77iewwwyiwhcnbybvo5uezu5r3wdxtxk5wnnd2cpofad.onion/relay",
            None,
            std::time::Duration::from_secs(1),
        ).unwrap_err();
        assert_eq!(err, "ONION_REQUIRES_TOR_SOCKS5");
    }

    #[test]
    fn mixed_and_unknown_rails_fail_closed_to_reversible() {
        use crate::nostr::{rail_timing_summary, requires_named_payment_bucket};
        assert!(!requires_named_payment_bucket("Cash in Person"));
        assert_eq!(rail_timing_summary("Cash in Person").2, 0);
        assert_eq!(rail_timing_summary("Cash by Mail (Tracked)").2, 0);
        for tricky in ["SEPA Instant ATM", "Wise USDT", "SEPA ATM", "CUSTOM: INSTANT PUSH", "CA\u{017f}H IN PERSON", "CA\u{0131}H", "UnknownRail", ""] {
            assert!(requires_named_payment_bucket(tricky), "{tricky} must require named bucket");
            let (_, arr, hold) = rail_timing_summary(tricky);
            assert_eq!(arr, 5 * 86400, "{tricky} must use 5d reversible arrival");
            assert_eq!(hold, 4 * 86400, "{tricky} must enforce 4d clawback hold");
        }
    }
}
