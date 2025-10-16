import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Confirmation from "./DonationPopup";
import MapView from "./MapView";
import "../styles/list.css";
const BASE_URL = import.meta.env.VITE_BASE_URL;

export default function DonationsList() {
    const [recipients, setRecipients] = useState([]);
    const [currentElement, setCurrentElement] = useState([]);
    const [isPopupOpen, setPopupOpen] = useState(false);
    const [coords, setCoords] = useState(null);
    const [radiusKm, setRadiusKm] = useState(25);
    const navigate = useNavigate();

    useEffect(() => {
        let watchId;
        const fetchRecipients = async (coords) => {
            try {
                const url = new URL(`${BASE_URL}/api/lists/donations-list`);
                if (coords) {
                    url.searchParams.set('lat', coords.latitude);
                    url.searchParams.set('lng', coords.longitude);
                    url.searchParams.set('maxKm', String(radiusKm));
                }
                const response = await fetch(url.toString(), {
                    method: "GET",
                    headers: {
                        authorization: "Bearer " + localStorage.getItem("token"),
                    },
                });
                if (!response.ok) throw new Error("Network response was not ok");
                const data = await response.json();
                setRecipients(data.recipientRequests);
            } catch (error) {
                console.error("Error in fetching:", error);
            }
        };

        if (!isPopupOpen) {
            if (navigator.geolocation) {
                navigator.geolocation.getCurrentPosition(
                    (pos) => { setCoords(pos.coords); fetchRecipients(pos.coords); },
                    () => fetchRecipients(null),
                    { enableHighAccuracy: true, maximumAge: 60000 }
                );
                watchId = navigator.geolocation.watchPosition(
                    (pos) => { setCoords(pos.coords); fetchRecipients(pos.coords); },
                    () => {},
                    { enableHighAccuracy: true, maximumAge: 60000 }
                );
            } else {
                fetchRecipients(null);
            }
            const interval = setInterval(() => fetchRecipients(null), 10000);
            return () => {
                clearInterval(interval);
                if (watchId && navigator.geolocation) {
                    navigator.geolocation.clearWatch(watchId);
                }
            };
        }
    }, [isPopupOpen, radiusKm]);

    function handleClick(element) {
        setCurrentElement(element);
        setPopupOpen(true);
    }

    return (
        <div>
            <div className="list-heading">Nearby Requests</div>
            <div style={{ margin: '12px 0' }}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 8 }}>
                    <label>Radius:</label>
                    <select value={radiusKm} onChange={(e) => setRadiusKm(Number(e.target.value))}>
                        {[5, 10, 15, 25, 50].map(r => (
                            <option key={r} value={r}>{r} km</option>
                        ))}
                    </select>
                </div>
                <MapView
                    apiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY}
                    center={coords ? { lat: coords.latitude, lng: coords.longitude } : undefined}
                    markers={recipients
                        .filter(r => r?.toLocation?.coordinates)
                        .map(r => ({
                            lat: r.toLocation.coordinates[1],
                            lng: r.toLocation.coordinates[0],
                            title: `${r.category} - ${r.addressTo?.city || ''}`.trim(),
                        }))}
                />
            </div>
            <div className="mainContainer">
                {recipients.map((element) => (
                    <Donation key={element._id} element={element} onDonateClick={handleClick} />
                ))}
            </div>
            <div className="bottom-btns">
                <button
                    className="btns-3"
                    onClick={() => {
                        navigate("/donationRequest");
                    }}
                >
                    Custom Donation
                </button>
            </div>
            {isPopupOpen && (
                <Confirmation
                    element={currentElement}
                    onClose={() => setPopupOpen(false)}
                />
            )}
        </div>
    );
}

function Donation({ element, onDonateClick }) {
    return (
        <div className="product-container">
            <div className="product-image-container">
                <img
                    className="product-image"
                    src="/assets/images/mapapi.png"
                    style={{ width: "100%" }}
                    alt=""
                />
            </div>
            <div className="description">
                Description: {element.description}
            </div>
            <div className="serves">To Serve: {element.toServe}</div>
            <div className="date">
                Date: {new Date(element.date).toLocaleDateString("en-GB")}
            </div>
            <div className="addresspro">
                Address: {element.addressTo.city},{" "}
                {element.addressTo.postalcode}
            </div>
            <div className="category">Category: {element.category}</div>
            <div className="container-button">
                <button onClick={() => onDonateClick(element)} className="btn">
                    Donate
                </button>
            </div>
        </div>
    );
}
