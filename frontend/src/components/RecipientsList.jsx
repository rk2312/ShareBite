import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Confirmation from "./RecipientPopup";
import MapView from "./MapView";
import "../styles/list.css";

const BASE_URL = import.meta.env.VITE_BASE_URL;

export default function RecipientsList() {
    const [donations, setDonations] = useState([]);
    const [currentElement, setCurrentElement] = useState([]);
    const [isPopupOpen, setPopupOpen] = useState(false);
    const [coords, setCoords] = useState(null);
    const [radiusKm, setRadiusKm] = useState(25);
    const navigate = useNavigate();

    useEffect(() => {
        let watchId;
        const fetchDonations = async (coords) => {
            try {
                const url = new URL(`${BASE_URL}/api/lists/recipients-list`);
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
                setDonations(data.donationRequests);
            } catch (error) {
                console.error("Error in fetching:", error);
            }
        };

        if (!isPopupOpen) {
            if (navigator.geolocation) {
                navigator.geolocation.getCurrentPosition(
                    (pos) => { setCoords(pos.coords); fetchDonations(pos.coords); },
                    () => fetchDonations(null),
                    { enableHighAccuracy: true, maximumAge: 60000 }
                );
                watchId = navigator.geolocation.watchPosition(
                    (pos) => { setCoords(pos.coords); fetchDonations(pos.coords); },
                    () => {},
                    { enableHighAccuracy: true, maximumAge: 60000 }
                );
            } else {
                fetchDonations(null);
            }
            const interval = setInterval(() => fetchDonations(null), 10000);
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
            <div className="list-heading">Nearby Donations</div>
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
                    markers={donations
                        .filter(d => d?.fromLocation?.coordinates)
                        .map(d => ({
                            lat: d.fromLocation.coordinates[1],
                            lng: d.fromLocation.coordinates[0],
                            title: `${d.category} - ${d.addressFrom?.city || ''}`.trim(),
                        }))}
                />
            </div>
            <div className="mainContainer">
                {donations.map((element) => (
                    <Recipient key={element._id} element={element} onRequestClick={handleClick} />
                ))}
            </div>
            <div className="bottom-btns">
                <button
                    className="btns-3"
                    onClick={() => {
                        navigate("/recipientRequest");
                    }}
                >
                    Custom Request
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

function Recipient({ element, onRequestClick }) {
    return (
        <div className="product-container">
            <div className="product-image-container">
                <img
                    className="product-image"
                    src="/assets/images/mapapi.png"
                    style={{ width: "100%" }}
                    alt="hello"
                />
            </div>
            <div className="description">
                Description: {element.description}
            </div>
            <div className="serves">Serves: {element.serves}</div>
            <div className="date">
                Date: {new Date(element.date).toLocaleDateString("en-GB")}
            </div>
            <div className="addresspro">
                Address: {element.addressFrom.city} ,{" "}
                {element.addressFrom.postalcode}
            </div>
            <div className="category">Category: {element.category}</div>
            <div className="container-button">
                <button onClick={() => onRequestClick(element)} className="btn">
                    Accept
                </button>
            </div>
        </div>
    );
}
