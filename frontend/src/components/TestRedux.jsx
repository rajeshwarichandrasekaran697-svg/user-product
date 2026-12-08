import { useSelector, useDispatch } from "react-redux";
import { login, logout } from '../features/auth/authSlice';

function TestRedux(){
    const { user, isLoggedIn } = useSelector(
        (state) => state.auth
    );

    const dispatch = useDispatch();

    return (
        <div>
            <h2>
                {isLoggedIn ? `Welcome ${user}` : 'Please Login'}
            </h2>

            <button onClick={() => dispatch(login('Ashok'))}>
                Login
            </button>

            <button onClick={() => dispatch(logout())}>
                Logout
            </button>
        </div>
    );
}

export default TestRedux;