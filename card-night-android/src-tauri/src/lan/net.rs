//! Which addresses guests can use, and which peers may connect.

use std::net::{IpAddr, Ipv4Addr, UdpSocket};

/// Home networks, hotspots and this device itself. Nothing from the internet.
pub fn is_local(ip: IpAddr) -> bool {
    match ip {
        IpAddr::V4(ip) => ip.is_private() || ip.is_link_local() || ip.is_loopback(),
        IpAddr::V6(_) => false, // we only listen on IPv4
    }
}

/// Mobile data, VPN and virtual interfaces: guests nearby can't reach these.
fn is_remote(name: &str) -> bool {
    const PREFIXES: [&str; 20] = [
        "ccmni", "ccemni", "pdp", "ppp", "wwan", "seth", "sipa", "v4-", "clat", "tun", "tap", "ipsec", "wg", "utun",
        "tailscale", "zt", "dummy", "veth", "docker", "br-",
    ];
    name.contains("rmnet") || PREFIXES.iter().any(|p| name.starts_with(p))
}

/// Lower is better. `route` is the address Android uses for the internet.
fn rank(name: &str, ip: Ipv4Addr, route: Option<Ipv4Addr>) -> u8 {
    let online = route == Some(ip);
    let wifi = name.starts_with("wlan");
    let own_network = ["ap", "swlan", "softap"].iter().any(|p| name.starts_with(p))
        || (wifi && !online && (name != "wlan0" || ip.octets()[3] == 1));
    match () {
        _ if ip.is_link_local() => 5,
        _ if own_network => 0, // someone turned the hotspot on, so it is meant to be used
        _ if online => 1,
        _ if wifi => 2,
        _ if ["eth", "en", "usb", "rndis", "ncm", "bt-pan"].iter().any(|p| name.starts_with(p)) => 3,
        _ => 4,
    }
}

pub fn best_first(list: &[(String, Ipv4Addr)], route: Option<Ipv4Addr>) -> Vec<Ipv4Addr> {
    let mut found: Vec<_> = list
        .iter()
        .filter(|(name, ip)| !ip.is_loopback() && is_local(IpAddr::V4(*ip)) && !is_remote(name))
        .map(|(name, ip)| (rank(name, *ip, route), *ip))
        .collect();
    found.sort_by_key(|(rank, _)| *rank);
    let mut out: Vec<Ipv4Addr> = Vec::new();
    for (_, ip) in found {
        if !out.contains(&ip) {
            out.push(ip);
        }
    }
    out
}

fn interfaces() -> Vec<(String, Ipv4Addr)> {
    let all = if_addrs::get_if_addrs().unwrap_or_default();
    all.into_iter()
        .filter_map(|i| match i.ip() {
            IpAddr::V4(ip) => Some((i.name, ip)),
            IpAddr::V6(_) => None,
        })
        .collect()
}

/// This device's addresses for guests, best guess first.
pub fn addresses() -> Vec<Ipv4Addr> {
    // Connecting a UDP socket sends nothing; it only picks the outgoing address.
    let route = UdpSocket::bind("0.0.0.0:0")
        .and_then(|s| s.connect("192.0.2.1:9").and_then(|_| s.local_addr()))
        .ok()
        .and_then(|a| match a.ip() {
            IpAddr::V4(ip) => Some(ip),
            IpAddr::V6(_) => None,
        });
    best_first(&interfaces(), route)
}

/// False when a connection came in over mobile data or a VPN.
pub fn came_from_nearby(peer: IpAddr, own: IpAddr) -> bool {
    is_local(peer) && (own.is_loopback() || !interfaces().iter().any(|(name, ip)| IpAddr::V4(*ip) == own && is_remote(name)))
}
